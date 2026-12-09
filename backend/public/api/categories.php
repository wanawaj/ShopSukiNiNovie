<?php
require_once __DIR__.'/../../config/bootstrap.php';require_method('GET');$q=$pdo->query('SELECT id,name FROM categories ORDER BY name');json_response(['categories'=>$q->fetchAll()]);
