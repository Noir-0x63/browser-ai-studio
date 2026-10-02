mod broker;

use broker::{
    get_permission_policy, list_agent_directory, read_agent_text_file, run_agent_command,
    set_conversation_workspace, set_permission_policy, write_agent_text_file, BrokerState,
};
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let data_directory = app.path().app_data_dir()?;
            app.manage(BrokerState::load(
                data_directory.join("agent-permissions.json"),
            ));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_permission_policy,
            set_permission_policy,
            set_conversation_workspace,
            list_agent_directory,
            read_agent_text_file,
            write_agent_text_file,
            run_agent_command
        ])
        .run(tauri::generate_context!())
        .expect("error while running Reverie Studio");
}
