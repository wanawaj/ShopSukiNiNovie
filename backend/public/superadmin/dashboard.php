<?php
require_once __DIR__.'/../../config/bootstrap.php';
$user=current_user($pdo);
$requestedPath=parse_url($_SERVER['REQUEST_URI']??'/',PHP_URL_PATH)?:'/';
$portal=basename(dirname($requestedPath));
if(!$user||!in_array($user['role'],['admin','super_admin'],true)){header('Location: /superadmin/login.php');exit;}
if($user['role']==='super_admin'&&$portal!=='superadmin'){header('Location: /superadmin/dashboard.php');exit;}
if($user['role']==='admin'&&$portal!=='admin'){header('Location: /admin/dashboard.php');exit;}
header_remove('Content-Type');header('Content-Type: text/html; charset=utf-8');
$root=$user['role']==='super_admin'?'/superadmin':'/admin';
?>
<!doctype html>
<html lang="en">
<head>
 <meta charset="utf-8">
 <meta name="viewport" content="width=device-width, initial-scale=1">
 <title>ShopSuki Management</title>
 <link rel="stylesheet" href="/assets/portal.css">
 <link rel="stylesheet" href="/assets/admin.css">
 <link rel="stylesheet" href="/assets/superadmin-dashboard.css">
 <link rel="stylesheet" href="/assets/superadmin-storefront-theme.css">
</head>
<body class="admin-body" data-root="<?=$root?>">
 <header class="admin-top">
  <a class="portal-brand" href="/" aria-label="ShopSuki home">
   <img src="/images/sprinting-shopper-cart.webp" alt="">
   <span class="portal-word">shop<span>suki</span></span>
   <small>Management</small>
  </a>
  <div class="admin-identity">
   <span><?=htmlspecialchars($user['full_name'],ENT_QUOTES,'UTF-8')?> | <?=htmlspecialchars(str_replace('_',' ',$user['role']),ENT_QUOTES,'UTF-8')?></span>
   <button id="adminLogout" class="admin-logout">Sign out</button>
  </div>
 </header>
 <div class="admin-layout">
  <aside><nav id="adminNav" aria-label="Admin sections"></nav></aside>
  <main class="admin-main">
   <div id="adminApp" data-role="<?=htmlspecialchars($user['role'],ENT_QUOTES,'UTF-8')?>" data-name="<?=htmlspecialchars($user['full_name'],ENT_QUOTES,'UTF-8')?>" data-must-change="<?=(int)$user['must_change_password']?>">
    <p class="admin-loading">Loading dashboard...</p>
   </div>
  </main>
 </div>
 <div id="adminDialog" class="admin-dialog" hidden></div>
 <script src="/assets/admin.js" defer></script>
 <script src="/assets/admin-orders.js" defer></script>
 <script src="/assets/admin-display-cleanup.js" defer></script>
</body>
</html>
