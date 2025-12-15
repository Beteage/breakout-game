extends Node

enum GameState {
	MAIN_MENU,
	PLAYING,
	PAUSED,
	DIALOGUE,
	CUTSCENE
}

var current_state = GameState.MAIN_MENU

func _ready():
	process_mode = Node.PROCESS_MODE_ALWAYS # Keep running even when paused

func set_state(new_state):
	current_state = new_state
	match current_state:
		GameState.PLAYING:
			get_tree().paused = false
			EventBus.game_resumed.emit()
		GameState.PAUSED:
			get_tree().paused = true
			EventBus.game_paused.emit()
		GameState.DIALOGUE:
			get_tree().paused = true # Optional: pause world during dialogue?
			# logic for dialogue state
		GameState.MAIN_MENU:
			get_tree().paused = false
			# Load main menu scene

func _input(event):
	if event.is_action_pressed("ui_cancel"): # Escape key usually
		toggle_pause()

func toggle_pause():
	if current_state == GameState.PLAYING:
		set_state(GameState.PAUSED)
	elif current_state == GameState.PAUSED:
		set_state(GameState.PLAYING)
