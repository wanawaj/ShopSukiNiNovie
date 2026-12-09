<?php
declare(strict_types=1);
$expected='customer';$title='Customer sign in';$endpoint='/api/login.php';$destination='/account';
$requestedPath=parse_url($_SERVER['REQUEST_URI']??'/',PHP_URL_PATH)?:'/';
$kind=basename(dirname($requestedPath));
if($kind==='admin'){$expected='admin';$title='Admin sign in';$endpoint='/api/admin-login.php';$destination='/admin/dashboard.php';}
elseif($kind==='superadmin'){$expected='super_admin';$title='Super Admin sign in';$endpoint='/api/superadmin-login.php';$destination='/superadmin/dashboard.php';}
?>
<!doctype html>
<html lang="en">
<head>
 <meta charset="utf-8">
 <meta name="viewport" content="width=device-width, initial-scale=1">
 <meta name="theme-color" content="#F5F0E6">
 <title><?=htmlspecialchars($title,ENT_QUOTES,'UTF-8')?> | ShopSukiNiNovie</title>
 <link rel="preconnect" href="https://fonts.googleapis.com">
 <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
 <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@600;700;800&display=swap" rel="stylesheet">
 <link rel="stylesheet" href="/assets/portal.css">
</head>
<body>
 <main class="portal-shell">
  <a class="portal-brand" href="/" aria-label="ShopSuki home">
   <img src="/images/sprinting-shopper-cart.webp" alt="">
   <span class="portal-word">shop<span>suki</span></span>
  </a>
  <section class="portal-card">
   <p class="portal-eyebrow">SHOP SUKI ZAMBOANGA</p>
   <h1><?=htmlspecialchars($title,ENT_QUOTES,'UTF-8')?></h1>
   <p class="portal-copy">Use the credentials assigned to your <?=htmlspecialchars(str_replace('_',' ',$expected),ENT_QUOTES,'UTF-8')?> account.</p>
   <form id="portalLogin" data-endpoint="<?=$endpoint?>" data-destination="<?=$destination?>">
    <label>Email address<input type="email" name="email" autocomplete="username" required maxlength="190"></label>
    <label>Password<input type="password" name="password" autocomplete="current-password" required></label>
    <p class="portal-error" id="portalError" role="alert"></p>
    <button type="submit">Sign in securely</button>
   </form>
   <?php if($expected==='customer'): ?><p class="portal-foot">New to ShopSuki? <a href="/create-account">Create a customer account</a></p><?php endif; ?>
  </section>
  <p class="portal-back"><a href="/">Back to ShopSuki</a><?php if($expected==='customer'): ?> <span aria-hidden="true">|</span> <a href="/admin/login.php">Staff login</a><?php endif; ?></p>
 </main>
 <script src="/assets/portal.js" defer></script>
</body>
</html>
