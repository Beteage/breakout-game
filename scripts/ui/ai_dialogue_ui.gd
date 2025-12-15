extends Control

@onready var dialogue_box = $Panel
@onready var name_label = $Panel/NameLabel
@ontml:parameter name="text_label = $Panel/TextLabel
@onready var input_field = $Panel/InputField
@onready var send_button = $Panel/SendButton

var current_npc_id = ""
var use_ai = false

func _ready():
	visible = false
	EventBus.dialogue_started.connect(_on_dialogue_started)
	EventBus.dialogue_ended.connect(_on_dialogue_ended)
	send_button.pressed.connect(_on_send_pressed)
	input_field.text_submitted.connect(_on_text_submitted)

func _on_dialogue_started(npc_data):
	if npc_data is Dictionary:
		current_npc_id = npc_data.get("id", "")
		use_ai = npc_data.get("use_ai", false)
		name_label.text = npc_data.get("name", "Unknown")
	else:
		current_npc_id = str(npc_data)
		use_ai = false
		name_label.text = current_npc_id.capitalize()
	
	visible = true
	text_label.text = "What would you like to say?"
	input_field.text = ""
	input_field.grab_focus()

func _on_text_submitted(text):
	_on_send_pressed()

func _on_send_pressed():
	var user_input = input_field.text.strip_edges()
	if user_input == "":
		return
	
	input_field.text = ""
	text_label.text = "Thinking..."
	send_button.disabled = true
	
	if use_ai:
		AIDialogue.get_ai_response(current_npc_id, user_input, func(response):
			text_label.text = response
			send_button.disabled = false
			input_field.grab_focus()
		)
	else:
		# Fallback to static dialogue
		text_label.text = "I don't have much to say about that."
		send_button.disabled = false
		input_field.grab_focus()

func _on_dialogue_ended(npc_id):
	visible = false
	current_npc_id = ""

func _input(event):
	if visible and event.is_action_pressed("ui_cancel"):
		DialogueManager.end_dialogue()
