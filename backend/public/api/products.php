<?php
require_once __DIR__.'/../../config/bootstrap.php';require_method('GET');
$q=$pdo->query('SELECT p.id,p.category_id,p.name,p.description,p.price,p.stock,p.image_url,p.is_featured,c.name AS category,d.source_id,d.handle,d.brand,d.source_available,d.data_json FROM products p JOIN categories c ON c.id=p.category_id LEFT JOIN product_catalog_details d ON d.product_id=p.id ORDER BY p.name LIMIT 20000');$items=array_map('product_payload',$q->fetchAll());json_response(['products'=>$items,'count'=>count($items)]);
