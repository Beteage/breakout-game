extends CharacterBody2D

class_name Player

# Stats
@export var speed: float = 120.0
@export var run_speed: float = 200.0
@export var acceleration: float = 800.0
@export var friction: float = 1000.0

# Components
@onready var animation_player = $AnimationPlayer # Placeholder for future
@onready var interaction_area = $InteractionArea
@onready var interaction_prompt = $InteractionPrompt

# State
var current_interactable = null
var current_speed: float = speed
var is_running: bool = false
var input_vector: Vector2 = Vector2.ZERO

func _ready():
	add_to_group("player")

func _physics_process(delta):
	process_movement(delta)
	check_for_interactables()
	process_interaction()

func process_movement(delta):
	input_vector = Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
	
	if Input.is_action_pressed("ui_accept"): # Shift usually map to run
		is_running = true # Simplify for now, map shift later
		current_speed = run_speed
	else:
		is_running = false
		current_speed = speed

	if input_vector != Vector2.ZERO:
		velocity = velocity.move_toward(input_vector * current_speed, acceleration * delta)
		# Update animation state here later
	else:
		velocity = velocity.move_toward(Vector2.ZERO, friction * delta)
	
	move_and_slide()
	
	# Noise generation based on movement
	if velocity.length() > 10:
		var noise_level = 0
		if is_running:
			noise_level = 50
		else:
			noise_level = 10
		# potentially emit noise signal here

func check_for_interactables():
	# Check for nearby interactables and show prompt
	var areas = interaction_area.get_overlapping_areas()
	var bodies = interaction_area.get_overlapping_bodies()
	
	var closest_interactable = null
	for area in areas:
		if area.has_method("interact"):
			closest_interactable = area
			break
	
	if not closest_interactable:
		for body in bodies:
			if body != self and body.has_method("interact"):
				closest_interactable = body
				break
	
	if closest_interactable != current_interactable:
		current_interactable = closest_interactable
		if current_interactable:
			interaction_prompt.show_prompt(current_interactable)
		else:
			interaction_prompt.hide_prompt()

func process_interaction():
	if Input.is_action_just_pressed("interact"): # E key
		# Check areas first (items)
		var areas = interaction_area.get_overlapping_areas()
		for area in areas:
			if area.has_method("interact"):
				area.interact(self)
				return # Interact with one thing at a time

		# Then check bodies (NPCs, Physics objects)
		var interactables = interaction_area.get_overlapping_bodies()
		if interactables.size() > 0:
			var target = interactables[0]
			if target.has_method("interact"):
				target.interact(self)

func take_damage(amount: int):
	GameState.modify_health(-amount)
	# Play hurt animation
