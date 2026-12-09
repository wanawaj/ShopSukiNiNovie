<?php
require_once __DIR__.'/../../../config/bootstrap.php';require_method('GET');$u=require_admin($pdo,'products.manage');json_response(['categories'=>$pdo->query('SELECT id,name FROM categories ORDER BY name')->fetchAll()]);
