extends Control

@onready var dialogue_box = $Panel
@onready var name_label = $Panel/NameLabel
@onready var text_label = $Panel/TextLabel
@onready var options_container = $Panel/OptionsContainer

func _ready():
	visible = false
	EventBus.dialogue_started.connect(_on_dialogue_started)
	EventBus.dialogue_updated.connect(_on_dialogue_updated)
	EventBus.dialogue_ended.connect(_on_dialogue_ended)

func _on_dialogue_started(npc_id):
	visible = true
	# Set name based on npc_id or data look up
	name_label.text = npc_id.capitalize() 

func _on_dialogue_updated(node_data):
	text_label.text = node_data.get("text", "...")
	
	# Clear old options
	for child in options_container.get_children():
		child.queue_free()
	
	# Create new options
	var options = node_data.get("options", [])
	for opt in options:
		var btn = Button.new()
		btn.text = opt.get("text", "Continue")
		btn.connect("pressed", Callable(self, "_on_option_selected").bind(opt.get("next", "end")))
		options_container.add_child(btn)

func _on_option_selected(next_node_id):
	DialogueManager.advance_dialogue(next_node_id)

func _on_dialogue_ended(npc_id):
	visible = false
