extends Node

var api_config = {}
var npc_personalities = {}
var conversation_history = {} # Track conversation per NPC

func _ready():
	load_config()
	load_personalities()

func load_config():
	var file = FileAccess.open("res://config/api_config.json", FileAccess.READ)
	if file:
		var json = JSON.new()
		if json.parse(file.get_as_text()) == OK:
			api_config = json.get_data()
			print("API config loaded")

func load_personalities():
	var file = FileAccess.open("res://data/npc_personalities.json", FileAccess.READ)
	if file:
		var json = JSON.new()
		if json.parse(file.get_as_text()) == OK:
			npc_personalities = json.get_data()
			print("NPC personalities loaded")

func get_ai_response(npc_id: String, user_message: String, callback: Callable):
	if not npc_personalities.has(npc_id):
		print("No personality for NPC: ", npc_id)
		callback.call("I have nothing to say.")
		return
	
	var personality = npc_personalities[npc_id]
	
	# Initialize conversation history if needed
	if not conversation_history.has(npc_id):
		conversation_history[npc_id] = []
	
	# Build messages array for API
	var messages = []
	
	# Add system prompt
	messages.append({
		"role": "system",
		"content": personality.get("system_prompt", "You are a character in a prison escape game.")
	})
	
	# Add conversation history (last 5 exchanges)
	var history = conversation_history[npc_id]
	var start_idx = max(0, history.size() - 10) # Last 5 exchanges = 10 messages
	for i in range(start_idx, history.size()):
		messages.append(history[i])
	
	# Add current user message
	messages.append({
		"role": "user",
		"content": user_message
	})
	
	# Make HTTP request
	var http = HTTPRequest.new()
	add_child(http)
	
	var perplexity_config = api_config.get("perplexity", {})
	var url = perplexity_config.get("endpoint", "")
	var headers = [
		"Content-Type: application/json",
		"Authorization: Bearer " + perplexity_config.get("api_key", "")
	]
	
	var body = {
		"model": perplexity_config.get("model", "llama-3.1-sonar-small-128k-chat"),
		"messages": messages,
		"max_tokens": perplexity_config.get("max_tokens", 200),
		"temperature": perplexity_config.get("temperature", 0.7)
	}
	
	http.request_completed.connect(func(result, response_code, headers_resp, body_resp):
		_on_request_completed(result, response_code, body_resp, npc_id, user_message, callback, http)
	)
	
	var json_body = JSON.stringify(body)
	var error = http.request(url, headers, HTTPClient.METHOD_POST, json_body)
	
	if error != OK:
		print("HTTP Request failed: ", error)
		callback.call("*silence*")
		http.queue_free()

func _on_request_completed(result, response_code, body, npc_id, user_message, callback, http_node):
	http_node.queue_free()
	
	if result != HTTPRequest.RESULT_SUCCESS:
		print("Request failed: ", result)
		callback.call("*looks away*")
		return
	
	if response_code != 200:
		print("API error: ", response_code)
		callback.call("*mumbles something*")
		return
	
	var json = JSON.new()
	var parse_result = json.parse(body.get_string_from_utf8())
	
	if parse_result != OK:
		print("JSON parse error")
		callback.call("*confused silence*")
		return
	
	var data = json.get_data()
	var ai_response = data.get("choices", [{}])[0].get("message", {}).get("content", "*no response*")
	
	# Save to conversation history
	conversation_history[npc_id].append({"role": "user", "content": user_message})
	conversation_history[npc_id].append({"role": "assistant", "content": ai_response})
	
	print("AI Response from ", npc_id, ": ", ai_response)
	callback.call(ai_response)

func clear_conversation(npc_id: String):
	if conversation_history.has(npc_id):
		conversation_history[npc_id].clear()
