<?php
require_once __DIR__.'/../../config/bootstrap.php';require_method('GET');$u=current_user($pdo);json_response(['user'=>$u?['id'=>(string)$u['id'],'fullName'=>$u['full_name'],'email'=>$u['email'],'phone'=>$u['phone'],'address'=>$u['address'],'role'=>$u['role'],'mustChangePassword'=>(bool)$u['must_change_password'],'createdAt'=>$u['created_at']]:null,'csrfToken'=>$_SESSION['csrf_token']]);
