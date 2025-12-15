extends CharacterBody2D

class_name GuardAI

enum State { IDLE, PATROL, CHASE, SEARCH }

@export var speed: float = 60.0
@export var run_speed: float = 140.0
@export var patrol_path: Path2D
@export var detection_range: float = 200.0
@export var fov_angle: float = 60.0

var current_state = State.PATROL
var target_player = null
var current_path_index: int = 0
var patrol_points: PackedVector2Array = []
var nav_agent: NavigationAgent2D # Placeholder if we had navmesh, using simple path following for now

@onready var vision_cone = $VisionCone
@onready var sprite = $Sprite2D
@onready var raycast = $RayCast2D

func _ready():
	if patrol_path:
		patrol_points = patrol_path.curve.get_baked_points()
	
	# Ensure RayCast ignores the guard itself and interactions
	raycast.add_exception(self)

func _physics_process(delta):
	match current_state:
		State.PATROL:
			process_patrol(delta)
			scan_for_player()
		State.CHASE:
			process_chase(delta)
			scan_for_player() # To check if lost line of sight

func process_patrol(delta):
	if patrol_points.is_empty():
		return
		
	var target = patrol_points[current_path_index]
	var direction = (target - global_position).normalized()
	velocity = direction * speed
	move_and_slide()
	
	# Rotate sprite/vision to face movement
	update_facing(direction)

	if global_position.distance_to(target) < 10.0:
		current_path_index = (current_path_index + 1) % patrol_points.size()

func process_chase(delta):
	if target_player:
		var direction = (target_player.global_position - global_position).normalized()
		velocity = direction * run_speed
		move_and_slide()
		update_facing(direction)
		
		# Increase suspicion while chasing
		GameState.modify_suspicion(10 * delta)
		
		if global_position.distance_to(target_player.global_position) > detection_range * 1.5:
			current_state = State.PATROL # Lost them
			target_player = null

func scan_for_player():
	var players = get_tree().get_nodes_in_group("player")
	if players.size() == 0:
		return
		
	var player = players[0]
	var direction_to_player = player.global_position - global_position
	var distance = direction_to_player.length()
	
	if distance < detection_range:
		# Check angle (dot product)
		var facing = Vector2.RIGHT.rotated(rotation) # Assuming sprite faces right by default
		if velocity.length() > 0:
			facing = velocity.normalized()
			
		var angle_to_player = facing.angle_to(direction_to_player)
		if abs(angle_to_player) < deg_to_rad(fov_angle / 2.0):
			# Check Line of Sight
			raycast.target_position = direction_to_player
			raycast.force_raycast_update()
			
			if not raycast.is_colliding() or raycast.get_collider() == player:
				print("Player detected!")
				current_state = State.CHASE
				target_player = player
				EventBus.player_detected.emit(player.global_position)

func update_facing(dir: Vector2):
	if dir.length() > 0:
		rotation = dir.angle()
