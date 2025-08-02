<?php
require_once '../config/database.php';
require_once '../includes/auth.php';
require_once '../includes/functions.php';

requireLogin();

header('Content-Type: application/json');

$database = new Database();
$db = $database->getConnection();
$user_id = getCurrentUserId();

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        getTasks($db, $user_id);
        break;
    case 'POST':
        createTask($db, $user_id);
        break;
    case 'PUT':
        updateTask($db, $user_id);
        break;
    case 'DELETE':
        deleteTask($db, $user_id);
        break;
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
}

function getTasks($db, $user_id) {
    $search = $_GET['search'] ?? '';
    $category = $_GET['category'] ?? '';
    $status = $_GET['status'] ?? '';
    
    $query = "SELECT t.*, c.name as category_name, c.color as category_color 
              FROM tasks t 
              LEFT JOIN categories c ON t.category_id = c.id 
              WHERE t.user_id = ?";
    $params = [$user_id];
    
    if (!empty($search)) {
        $query .= " AND (t.title LIKE ? OR t.description LIKE ?)";
        $search_term = "%$search%";
        $params[] = $search_term;
        $params[] = $search_term;
    }
    
    if (!empty($category)) {
        $query .= " AND t.category_id = ?";
        $params[] = $category;
    }
    
    if (!empty($status)) {
        $query .= " AND t.status = ?";
        $params[] = $status;
    }
    
    $query .= " ORDER BY t.created_at DESC";
    
    $stmt = $db->prepare($query);
    $stmt->execute($params);
    $tasks = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode(['success' => true, 'tasks' => $tasks]);
}

function createTask($db, $user_id) {
    $input = json_decode(file_get_contents('php://input'), true);
    
    $title = sanitizeInput($input['title'] ?? '');
    $description = sanitizeInput($input['description'] ?? '');
    $priority = $input['priority'] ?? 'medium';
    $status = $input['status'] ?? 'pending';
    $due_date = $input['due_date'] ?? null;
    $category_id = $input['category_id'] ?? null;
    
    if (empty($title)) {
        echo json_encode(['success' => false, 'error' => 'Title is required']);
        return;
    }
    
    $query = "INSERT INTO tasks (title, description, priority, status, due_date, category_id, user_id) 
              VALUES (?, ?, ?, ?, ?, ?, ?)";
    $stmt = $db->prepare($query);
    
    if ($stmt->execute([$title, $description, $priority, $status, $due_date, $category_id, $user_id])) {
        echo json_encode(['success' => true, 'message' => 'Task created successfully']);
    } else {
        echo json_encode(['success' => false, 'error' => 'Failed to create task']);
    }
}

function updateTask($db, $user_id) {
    $input = json_decode(file_get_contents('php://input'), true);
    
    $id = $input['id'] ?? 0;
    $title = sanitizeInput($input['title'] ?? '');
    $description = sanitizeInput($input['description'] ?? '');
    $priority = $input['priority'] ?? 'medium';
    $status = $input['status'] ?? 'pending';
    $due_date = $input['due_date'] ?? null;
    $category_id = $input['category_id'] ?? null;
    
    if (empty($title)) {
        echo json_encode(['success' => false, 'error' => 'Title is required']);
        return;
    }
    
    $query = "UPDATE tasks SET title = ?, description = ?, priority = ?, status = ?, 
              due_date = ?, category_id = ? WHERE id = ? AND user_id = ?";
    $stmt = $db->prepare($query);
    
    if ($stmt->execute([$title, $description, $priority, $status, $due_date, $category_id, $id, $user_id])) {
        echo json_encode(['success' => true, 'message' => 'Task updated successfully']);
    } else {
        echo json_encode(['success' => false, 'error' => 'Failed to update task']);
    }
}

function deleteTask($db, $user_id) {
    $input = json_decode(file_get_contents('php://input'), true);
    $id = $input['id'] ?? 0;
    
    $query = "DELETE FROM tasks WHERE id = ? AND user_id = ?";
    $stmt = $db->prepare($query);
    
    if ($stmt->execute([$id, $user_id])) {
        echo json_encode(['success' => true, 'message' => 'Task deleted successfully']);
    } else {
        echo json_encode(['success' => false, 'error' => 'Failed to delete task']);
    }
}
?>

