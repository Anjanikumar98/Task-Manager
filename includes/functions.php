<?php
function sanitizeInput($data) {
    $data = trim($data);
    $data = stripslashes($data);
    $data = htmlspecialchars($data);
    return $data;
}

function validateEmail($email) {
    return filter_var($email, FILTER_VALIDATE_EMAIL);
}

function hashPassword($password) {
    return password_hash($password, PASSWORD_DEFAULT);
}

function verifyPassword($password, $hash) {
    return password_verify($password, $hash);
}

function formatDate($date) {
    return date('M j, Y', strtotime($date));
}

function getPriorityBadgeClass($priority) {
    switch($priority) {
        case 'high': return 'badge-danger';
        case 'medium': return 'badge-warning';
        case 'low': return 'badge-success';
        default: return 'badge-secondary';
    }
}

function getStatusBadgeClass($status) {
    switch($status) {
        case 'completed': return 'badge-success';
        case 'in_progress': return 'badge-primary';
        case 'pending': return 'badge-secondary';
        default: return 'badge-secondary';
    }
}
?>
