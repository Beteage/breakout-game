extends Label

var target_object = null

func _ready():
	visible = false
	modulate = Color(1, 1, 1, 0.9)
	text = "[E] Interact"
	horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vertical_alignment = VERTICAL_ALIGNMENT_CENTER

func show_prompt(object):
	target_object = object
	visible = true
	global_position = object.global_position + Vector2(0, -40)

func hide_prompt():
	visible = false
	target_object = null

func _process(_delta):
	if visible and target_object:
		global_position = target_object.global_position + Vector2(0, -40)
