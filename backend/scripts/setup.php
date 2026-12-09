<?php
declare(strict_types=1);
require_once __DIR__.'/../config/database.php';
try {
 $pdo=db(); ensure_schema($pdo);
 $marker=$pdo->prepare("SELECT setting_value FROM system_settings WHERE setting_key='bootstrap_accounts_seeded'");$marker->execute();
 if($marker->fetchColumn()) { echo "Database tables are ready. Initial accounts were already created; nothing was duplicated.\n"; exit(0); }
 $accounts=[['Super Admin','superadmin@shopsuki.test','super_admin'],['Product Admin','admin.products@shopsuki.test','admin'],['Orders Admin','admin.orders@shopsuki.test','admin']];
 for($i=1;$i<=20;$i++)$accounts[]=[sprintf('Test Customer %02d',$i),sprintf('customer%02d@shopsuki.test',$i),'customer'];
 $pdo->beginTransaction();$insert=$pdo->prepare("INSERT INTO users (name,full_name,email,password_hash,password,role,status,must_change_password) VALUES (?,?,?,?,?,?, 'active',1)");$find=$pdo->prepare('SELECT id FROM users WHERE email=?');$created=[];$ids=[];
 foreach($accounts as [$name,$email,$role]){$find->execute([$email]);$id=$find->fetchColumn();if($id){$ids[$email]=(int)$id;continue;}$temp=rtrim(strtr(base64_encode(random_bytes(24)),'+/','-_'),'=').'aA7';$hash=password_hash($temp,PASSWORD_DEFAULT);$insert->execute([$name,$name,$email,$hash,$hash,$role]);$id=(int)$pdo->lastInsertId();$ids[$email]=$id;$created[]=['name'=>$name,'email'=>$email,'password'=>$temp,'role'=>$role];}
 $permissions=['admin.products@shopsuki.test'=>['dashboard.view','products.manage','categories.manage','inventory.manage'],'admin.orders@shopsuki.test'=>['dashboard.view','orders.manage','orders.status.update','customers.view']];$grant=$pdo->prepare('INSERT IGNORE INTO admin_permissions(user_id,permission) VALUES(?,?)');foreach($permissions as $email=>$list)foreach($list as $permission)$grant->execute([$ids[$email],$permission]);
 $set=$pdo->prepare("INSERT INTO system_settings(setting_key,setting_value) VALUES('bootstrap_accounts_seeded',?)");$set->execute([date(DATE_ATOM)]);$pdo->commit();
 $lines=["ShopSukiNiNovie one-time account credentials","Change each password at first login. Keep this file private and delete it after saving credentials securely.",""];
 foreach($created as $a)$lines[]=strtoupper(str_replace('_',' ',$a['role']))." | {$a['name']} | {$a['email']} | {$a['password']}";
 $privateDir=dirname(__DIR__,2).DIRECTORY_SEPARATOR.'private';if(!is_dir($privateDir))mkdir($privateDir,0700,true);$credentialFile=$privateDir.DIRECTORY_SEPARATOR.'initial-account-credentials.txt';file_put_contents($credentialFile,implode(PHP_EOL,$lines).PHP_EOL,LOCK_EX);
 echo "Created the 23 one-time bootstrap accounts. Existing accounts were preserved.\nTemporary credentials were saved outside the web root to private/initial-account-credentials.txt. Delete that file after saving them securely.\n";
} catch(Throwable $e){if(isset($pdo)&&$pdo instanceof PDO&&$pdo->inTransaction())$pdo->rollBack();fwrite(STDERR,$e->getMessage()."\n");exit(1);}
