use serde::{Deserialize, Serialize};
use std::{
    collections::HashMap,
    fs::{self, File},
    io::{Read, Write},
    path::{Path, PathBuf},
    process::Stdio,
    sync::Mutex,
    time::{Duration, SystemTime, UNIX_EPOCH},
};
use tokio::{process::Command, time::timeout};

const POLICY_VERSION: u8 = 1;
const DEFAULT_READ_LIMIT: usize = 2 * 1024 * 1024;
const MAX_READ_LIMIT: usize = 8 * 1024 * 1024;
const MAX_WRITE_BYTES: usize = 2 * 1024 * 1024;
const MAX_DIRECTORY_ENTRIES: usize = 10_000;
const MAX_PROCESS_OUTPUT: usize = 1024 * 1024;

#[derive(Clone, Copy, Debug, Default, Deserialize, Eq, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum PermissionMode {
    Chat,
    Read,
    #[default]
    Agent,
    Full,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
struct PermissionGrant {
    mode: PermissionMode,
    workspace: Option<PathBuf>,
}

impl Default for PermissionGrant {
    fn default() -> Self {
        Self {
            mode: PermissionMode::Agent,
            workspace: None,
        }
    }
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CapabilitySnapshot {
    filesystem: &'static str,
    shell: &'static str,
    network: &'static str,
    processes: &'static str,
    approvals: &'static str,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PolicySnapshot {
    version: u8,
    conversation_id: String,
    mode: PermissionMode,
    workspace: Option<String>,
    capabilities: CapabilitySnapshot,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DirectoryEntry {
    name: String,
    path: String,
    is_directory: bool,
    is_symlink: bool,
    size: u64,
    modified_ms: Option<u128>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TextFileResult {
    path: String,
    content: String,
    bytes_read: usize,
    truncated: bool,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CommandRequest {
    pub conversation_id: String,
    pub program: String,
    #[serde(default)]
    pub args: Vec<String>,
    pub cwd: Option<String>,
    #[serde(default)]
    pub network_approved: bool,
    pub timeout_ms: Option<u64>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CommandResult {
    status: Option<i32>,
    success: bool,
    stdout: String,
    stderr: String,
    stdout_truncated: bool,
    stderr_truncated: bool,
    sandboxed: bool,
    mode: PermissionMode,
}

pub struct BrokerState {
    store_path: PathBuf,
    grants: Mutex<HashMap<String, PermissionGrant>>,
}

impl BrokerState {
    pub fn load(store_path: PathBuf) -> Self {
        let grants = fs::read(&store_path)
            .ok()
            .and_then(|bytes| serde_json::from_slice(&bytes).ok())
            .unwrap_or_default();
        Self {
            store_path,
            grants: Mutex::new(grants),
        }
    }

    fn grant(&self, conversation_id: &str) -> Result<PermissionGrant, String> {
        validate_conversation_id(conversation_id)?;
        let grants = self
            .grants
            .lock()
            .map_err(|_| "El broker de permisos está bloqueado".to_string())?;
        Ok(grants.get(conversation_id).cloned().unwrap_or_default())
    }

    fn update<F>(&self, conversation_id: &str, update: F) -> Result<PermissionGrant, String>
    where
        F: FnOnce(&mut PermissionGrant),
    {
        validate_conversation_id(conversation_id)?;
        let mut grants = self
            .grants
            .lock()
            .map_err(|_| "El broker de permisos está bloqueado".to_string())?;
        let grant = grants.entry(conversation_id.to_string()).or_default();
        update(grant);
        let result = grant.clone();
        self.persist(&grants)?;
        Ok(result)
    }

    fn persist(&self, grants: &HashMap<String, PermissionGrant>) -> Result<(), String> {
        let parent = self
            .store_path
            .parent()
            .ok_or_else(|| "Ruta de configuración inválida".to_string())?;
        fs::create_dir_all(parent).map_err(display_error)?;
        let payload = serde_json::to_vec_pretty(grants).map_err(display_error)?;
        let temp_path = self.store_path.with_extension("json.tmp");
        let mut file = File::create(&temp_path).map_err(display_error)?;
        file.write_all(&payload).map_err(display_error)?;
        file.sync_all().map_err(display_error)?;
        fs::rename(&temp_path, &self.store_path).map_err(display_error)
    }
}

fn validate_conversation_id(value: &str) -> Result<(), String> {
    if value.is_empty()
        || value.len() > 200
        || !value
            .chars()
            .all(|character| character.is_ascii_alphanumeric() || matches!(character, '_' | '-'))
    {
        return Err("Identificador de conversación inválido".into());
    }
    Ok(())
}

fn display_error(error: impl std::fmt::Display) -> String {
    error.to_string()
}

fn capabilities(mode: PermissionMode) -> CapabilitySnapshot {
    match mode {
        PermissionMode::Chat => CapabilitySnapshot {
            filesystem: "none",
            shell: "none",
            network: "none",
            processes: "none",
            approvals: "always",
        },
        PermissionMode::Read => CapabilitySnapshot {
            filesystem: "workspace-read",
            shell: "none",
            network: "none",
            processes: "none",
            approvals: "on-escalation",
        },
        PermissionMode::Agent => CapabilitySnapshot {
            filesystem: "workspace-write",
            shell: "workspace",
            network: "on-approval",
            processes: "workspace",
            approvals: "on-risk",
        },
        PermissionMode::Full => CapabilitySnapshot {
            filesystem: "all",
            shell: "all",
            network: "all",
            processes: "all",
            approvals: "never",
        },
    }
}

fn snapshot(conversation_id: &str, grant: PermissionGrant) -> PolicySnapshot {
    PolicySnapshot {
        version: POLICY_VERSION,
        conversation_id: conversation_id.to_string(),
        mode: grant.mode,
        workspace: grant
            .workspace
            .map(|path| path.to_string_lossy().into_owned()),
        capabilities: capabilities(grant.mode),
    }
}

fn workspace_for(grant: &PermissionGrant) -> Result<PathBuf, String> {
    grant
        .workspace
        .clone()
        .ok_or_else(|| "Selecciona primero un workspace para esta conversación".to_string())
}

fn candidate_path(grant: &PermissionGrant, requested: &str) -> Result<PathBuf, String> {
    if requested.trim().is_empty() {
        return Err("La ruta está vacía".into());
    }
    let requested = PathBuf::from(requested);
    if requested.is_absolute() {
        Ok(requested)
    } else if let Some(workspace) = &grant.workspace {
        Ok(workspace.join(requested))
    } else if grant.mode == PermissionMode::Full {
        std::env::current_dir()
            .map(|directory| directory.join(requested))
            .map_err(display_error)
    } else {
        Err("Selecciona primero un workspace para esta conversación".into())
    }
}

fn ensure_scoped(grant: &PermissionGrant, canonical: &Path) -> Result<(), String> {
    if grant.mode == PermissionMode::Full {
        return Ok(());
    }
    let workspace = workspace_for(grant)?
        .canonicalize()
        .map_err(display_error)?;
    if canonical.starts_with(&workspace) {
        Ok(())
    } else {
        Err("La ruta está fuera del workspace concedido".into())
    }
}

fn resolve_existing(grant: &PermissionGrant, requested: &str) -> Result<PathBuf, String> {
    if grant.mode == PermissionMode::Chat {
        return Err("El modo Solo chat no permite acceso al filesystem".into());
    }
    let canonical = candidate_path(grant, requested)?
        .canonicalize()
        .map_err(display_error)?;
    ensure_scoped(grant, &canonical)?;
    Ok(canonical)
}

fn resolve_write_target(grant: &PermissionGrant, requested: &str) -> Result<PathBuf, String> {
    match grant.mode {
        PermissionMode::Chat | PermissionMode::Read => {
            return Err("El modo actual no permite escribir archivos".into())
        }
        PermissionMode::Agent | PermissionMode::Full => {}
    }
    let candidate = candidate_path(grant, requested)?;
    if candidate.exists() {
        let canonical = candidate.canonicalize().map_err(display_error)?;
        ensure_scoped(grant, &canonical)?;
        return Ok(canonical);
    }
    let parent = candidate
        .parent()
        .ok_or_else(|| "La ruta no tiene un directorio padre válido".to_string())?;
    let canonical_parent = parent.canonicalize().map_err(display_error)?;
    ensure_scoped(grant, &canonical_parent)?;
    let filename = candidate
        .file_name()
        .ok_or_else(|| "Nombre de archivo inválido".to_string())?;
    Ok(canonical_parent.join(filename))
}

#[tauri::command(rename_all = "camelCase")]
pub fn get_permission_policy(
    state: tauri::State<'_, BrokerState>,
    conversation_id: String,
) -> Result<PolicySnapshot, String> {
    state
        .grant(&conversation_id)
        .map(|grant| snapshot(&conversation_id, grant))
}

#[tauri::command(rename_all = "camelCase")]
pub fn set_permission_policy(
    state: tauri::State<'_, BrokerState>,
    conversation_id: String,
    mode: PermissionMode,
) -> Result<PolicySnapshot, String> {
    let grant = state.update(&conversation_id, |grant| grant.mode = mode)?;
    Ok(snapshot(&conversation_id, grant))
}

#[tauri::command(rename_all = "camelCase")]
pub fn set_conversation_workspace(
    state: tauri::State<'_, BrokerState>,
    conversation_id: String,
    path: String,
) -> Result<PolicySnapshot, String> {
    let canonical = PathBuf::from(path).canonicalize().map_err(display_error)?;
    if !canonical.is_dir() {
        return Err("El workspace debe ser un directorio existente".into());
    }
    let grant = state.update(&conversation_id, |grant| grant.workspace = Some(canonical))?;
    Ok(snapshot(&conversation_id, grant))
}

#[tauri::command(rename_all = "camelCase")]
pub fn list_agent_directory(
    state: tauri::State<'_, BrokerState>,
    conversation_id: String,
    path: String,
) -> Result<Vec<DirectoryEntry>, String> {
    let grant = state.grant(&conversation_id)?;
    let directory = resolve_existing(&grant, &path)?;
    if !directory.is_dir() {
        return Err("La ruta no es un directorio".into());
    }
    let mut entries = Vec::new();
    for item in fs::read_dir(&directory).map_err(display_error)? {
        if entries.len() >= MAX_DIRECTORY_ENTRIES {
            break;
        }
        let item = item.map_err(display_error)?;
        let metadata = fs::symlink_metadata(item.path()).map_err(display_error)?;
        let modified_ms = metadata
            .modified()
            .ok()
            .and_then(|time| time.duration_since(UNIX_EPOCH).ok())
            .map(|duration| duration.as_millis());
        entries.push(DirectoryEntry {
            name: item.file_name().to_string_lossy().into_owned(),
            path: item.path().to_string_lossy().into_owned(),
            is_directory: metadata.is_dir(),
            is_symlink: metadata.file_type().is_symlink(),
            size: metadata.len(),
            modified_ms,
        });
    }
    entries.sort_by(|left, right| left.name.to_lowercase().cmp(&right.name.to_lowercase()));
    Ok(entries)
}

#[tauri::command(rename_all = "camelCase")]
pub fn read_agent_text_file(
    state: tauri::State<'_, BrokerState>,
    conversation_id: String,
    path: String,
    max_bytes: Option<usize>,
) -> Result<TextFileResult, String> {
    let grant = state.grant(&conversation_id)?;
    let file_path = resolve_existing(&grant, &path)?;
    if !file_path.is_file() {
        return Err("La ruta no es un archivo regular".into());
    }
    let limit = max_bytes
        .unwrap_or(DEFAULT_READ_LIMIT)
        .clamp(1, MAX_READ_LIMIT);
    let mut file = File::open(&file_path).map_err(display_error)?;
    let mut bytes = Vec::with_capacity(limit.min(64 * 1024));
    std::io::Read::by_ref(&mut file)
        .take((limit + 1) as u64)
        .read_to_end(&mut bytes)
        .map_err(display_error)?;
    let truncated = bytes.len() > limit;
    if truncated {
        bytes.truncate(limit);
    }
    Ok(TextFileResult {
        path: file_path.to_string_lossy().into_owned(),
        bytes_read: bytes.len(),
        content: String::from_utf8_lossy(&bytes).into_owned(),
        truncated,
    })
}

#[tauri::command(rename_all = "camelCase")]
pub fn write_agent_text_file(
    state: tauri::State<'_, BrokerState>,
    conversation_id: String,
    path: String,
    content: String,
) -> Result<TextFileResult, String> {
    if content.len() > MAX_WRITE_BYTES {
        return Err(format!(
            "El contenido supera el límite de {} bytes",
            MAX_WRITE_BYTES
        ));
    }
    let grant = state.grant(&conversation_id)?;
    let file_path = resolve_write_target(&grant, &path)?;
    let stamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(display_error)?
        .as_nanos();
    let filename = file_path
        .file_name()
        .and_then(|name| name.to_str())
        .ok_or_else(|| "Nombre de archivo inválido".to_string())?;
    let temp_path = file_path.with_file_name(format!(".{filename}.reverie-{stamp}.tmp"));
    let mut file = File::create(&temp_path).map_err(display_error)?;
    file.write_all(content.as_bytes()).map_err(display_error)?;
    file.sync_all().map_err(display_error)?;
    fs::rename(&temp_path, &file_path).map_err(display_error)?;
    Ok(TextFileResult {
        path: file_path.to_string_lossy().into_owned(),
        bytes_read: content.len(),
        content: String::new(),
        truncated: false,
    })
}

fn truncate_output(bytes: Vec<u8>) -> (String, bool) {
    let truncated = bytes.len() > MAX_PROCESS_OUTPUT;
    let slice = if truncated {
        &bytes[..MAX_PROCESS_OUTPUT]
    } else {
        &bytes
    };
    (String::from_utf8_lossy(slice).into_owned(), truncated)
}

#[cfg(target_os = "linux")]
fn sandboxed_command(
    grant: &PermissionGrant,
    request: &CommandRequest,
    cwd: &Path,
) -> Result<Command, String> {
    let workspace = workspace_for(grant)?
        .canonicalize()
        .map_err(display_error)?;
    let relative_cwd = cwd
        .strip_prefix(&workspace)
        .map_err(|_| "El directorio de trabajo está fuera del workspace".to_string())?;
    let sandbox_cwd = Path::new("/workspace").join(relative_cwd);
    let mut command = Command::new("/usr/bin/bwrap");
    command
        .arg("--die-with-parent")
        .arg("--new-session")
        .arg("--unshare-all")
        .arg("--clearenv")
        .args(["--setenv", "HOME", "/tmp"])
        .args(["--setenv", "PATH", "/usr/local/bin:/usr/bin:/bin"])
        .args(["--setenv", "LANG", "C.UTF-8"])
        .args(["--proc", "/proc"])
        .args(["--dev", "/dev"])
        .args(["--tmpfs", "/tmp"]);

    for system_path in ["/usr", "/bin", "/lib", "/lib64", "/etc"] {
        if Path::new(system_path).exists() {
            command.args(["--ro-bind", system_path, system_path]);
        }
    }
    command.arg("--bind").arg(&workspace).arg("/workspace");
    command.arg("--chdir").arg(&sandbox_cwd);
    if request.network_approved {
        command.arg("--share-net");
    }
    command.arg("--");

    let requested_program = PathBuf::from(&request.program);
    if requested_program.is_absolute() && requested_program.starts_with(&workspace) {
        let relative_program = requested_program
            .strip_prefix(&workspace)
            .map_err(display_error)?;
        command.arg(Path::new("/workspace").join(relative_program));
    } else {
        command.arg(&request.program);
    }
    command.args(&request.args);
    Ok(command)
}

#[cfg(not(target_os = "linux"))]
fn sandboxed_command(
    _grant: &PermissionGrant,
    _request: &CommandRequest,
    _cwd: &Path,
) -> Result<Command, String> {
    Err("La ejecución confinada en modo Agente todavía no está disponible en esta plataforma. Usa Solo lectura o Full access.".into())
}

#[tauri::command(rename_all = "camelCase")]
pub async fn run_agent_command(
    state: tauri::State<'_, BrokerState>,
    request: CommandRequest,
) -> Result<CommandResult, String> {
    if request.program.trim().is_empty() {
        return Err("El programa está vacío".into());
    }
    let grant = state.grant(&request.conversation_id)?;
    if matches!(grant.mode, PermissionMode::Chat | PermissionMode::Read) {
        return Err("El modo actual no permite ejecutar procesos".into());
    }

    let cwd = match &request.cwd {
        Some(path) => resolve_existing(&grant, path)?,
        None if grant.mode == PermissionMode::Agent => workspace_for(&grant)?
            .canonicalize()
            .map_err(display_error)?,
        None => std::env::current_dir().map_err(display_error)?,
    };
    if !cwd.is_dir() {
        return Err("El directorio de trabajo no existe".into());
    }

    let sandboxed = grant.mode == PermissionMode::Agent;
    let mut command = if sandboxed {
        sandboxed_command(&grant, &request, &cwd)?
    } else {
        let mut command = Command::new(&request.program);
        command.args(&request.args).current_dir(&cwd);
        command
    };
    command
        .kill_on_drop(true)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());

    let timeout_ms = request.timeout_ms.unwrap_or(120_000).clamp(1_000, 600_000);
    let output = timeout(Duration::from_millis(timeout_ms), command.output())
        .await
        .map_err(|_| format!("El proceso superó el límite de {timeout_ms} ms"))?
        .map_err(display_error)?;
    let (stdout, stdout_truncated) = truncate_output(output.stdout);
    let (stderr, stderr_truncated) = truncate_output(output.stderr);
    Ok(CommandResult {
        status: output.status.code(),
        success: output.status.success(),
        stdout,
        stderr,
        stdout_truncated,
        stderr_truncated,
        sandboxed,
        mode: grant.mode,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temporary_directory(label: &str) -> PathBuf {
        let nonce = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .expect("system clock")
            .as_nanos();
        let directory = std::env::temp_dir().join(format!("reverie-{label}-{nonce}"));
        fs::create_dir_all(&directory).expect("create temporary directory");
        directory
    }

    #[test]
    fn permission_modes_have_stable_wire_names() {
        assert_eq!(
            serde_json::to_string(&PermissionMode::Chat).unwrap(),
            "\"chat\""
        );
        assert_eq!(
            serde_json::to_string(&PermissionMode::Read).unwrap(),
            "\"read\""
        );
        assert_eq!(
            serde_json::to_string(&PermissionMode::Agent).unwrap(),
            "\"agent\""
        );
        assert_eq!(
            serde_json::to_string(&PermissionMode::Full).unwrap(),
            "\"full\""
        );
    }

    #[test]
    fn scoped_modes_cannot_escape_the_workspace() {
        let workspace = temporary_directory("workspace");
        let outside = temporary_directory("outside");
        let inside_file = workspace.join("inside.txt");
        let outside_file = outside.join("outside.txt");
        fs::write(&inside_file, "inside").unwrap();
        fs::write(&outside_file, "outside").unwrap();

        let read_grant = PermissionGrant {
            mode: PermissionMode::Read,
            workspace: Some(workspace.clone()),
        };
        assert!(resolve_existing(&read_grant, "inside.txt").is_ok());
        assert!(resolve_existing(&read_grant, outside_file.to_str().unwrap()).is_err());

        let chat_grant = PermissionGrant {
            mode: PermissionMode::Chat,
            workspace: Some(workspace.clone()),
        };
        assert!(resolve_existing(&chat_grant, "inside.txt").is_err());

        let full_grant = PermissionGrant {
            mode: PermissionMode::Full,
            workspace: None,
        };
        assert!(resolve_existing(&full_grant, outside_file.to_str().unwrap()).is_ok());

        fs::remove_dir_all(workspace).unwrap();
        fs::remove_dir_all(outside).unwrap();
    }

    #[test]
    fn write_access_matches_the_selected_mode() {
        let workspace = temporary_directory("writes");
        let read_grant = PermissionGrant {
            mode: PermissionMode::Read,
            workspace: Some(workspace.clone()),
        };
        assert!(resolve_write_target(&read_grant, "blocked.txt").is_err());

        let agent_grant = PermissionGrant {
            mode: PermissionMode::Agent,
            workspace: Some(workspace.clone()),
        };
        let target = resolve_write_target(&agent_grant, "allowed.txt").unwrap();
        assert!(target.starts_with(workspace.canonicalize().unwrap()));

        fs::remove_dir_all(workspace).unwrap();
    }
}
