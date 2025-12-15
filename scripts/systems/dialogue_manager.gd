extends Node

var dialogue_data = {}
var current_dialogue_id = ""
var current_node_id = ""

func _ready():
	load_dialogue_data()

func load_dialogue_data():
	var file = FileAccess.open("res://data/dialogues.json", FileAccess.READ)
	if file:
		var json = JSON.new()
		var parse_result = json.parse(file.get_as_text())
		if parse_result == OK:
			dialogue_data = json.get_data()
			print("Dialogue data loaded successfully.")
		else:
			push_error("Failed to parse dialogues.json: " + json.get_error_message())
	else:
		push_error("dialogues.json not found!")

func start_dialogue(npc_id: String, use_ai: bool = false, npc_name: String = ""):
	if use_ai:
		# Use AI dialogue system
		GameManager.set_state(GameManager.GameState.DIALOGUE)
		var npc_data = {
			"id": npc_id,
			"name": npc_name if npc_name != "" else npc_id.capitalize(),
			"use_ai": true
		}
		EventBus.dialogue_started.emit(npc_data)
		return
	
	# Use static dialogue system
	if dialogue_data.has(npc_id):
		current_dialogue_id = npc_id
		current_node_id = "start" # Convention: always start at "start" node
		
		GameManager.set_state(GameManager.GameState.DIALOGUE)
		EventBus.dialogue_started.emit(npc_id)
		
		emit_current_dialogue_node()
	else:
		print("No dialogue found for NPC: ", npc_id)

func advance_dialogue(next_node_id: String):
	if next_node_id == "end":
		end_dialogue()
		return
		
	current_node_id = next_node_id
	emit_current_dialogue_node()

func emit_current_dialogue_node():
	var npc_data = dialogue_data.get(current_dialogue_id, {})
	var node_data = npc_data.get(current_node_id, {})
	
	# Process action if present
	var action = node_data.get("action", "")
	if action != "":
		process_dialogue_action(action)
	
	EventBus.dialogue_updated.emit(node_data)

func process_dialogue_action(action: String):
	var parts = action.split(":")
	if parts.size() < 2:
		return
		
	var action_type = parts[0]
	var action_value = parts[1]
	
	match action_type:
		"start_quest":
			QuestManager.start_quest(action_value)

func get_current_node_data() -> Dictionary:
	if dialogue_data.has(current_dialogue_id):
		return dialogue_data[current_dialogue_id].get(current_node_id, {})
	return {}

func end_dialogue():
	EventBus.dialogue_ended.emit(current_dialogue_id)
	GameManager.set_state(GameManager.GameState.PLAYING)
	current_dialogue_id = ""
	current_node_id = ""
