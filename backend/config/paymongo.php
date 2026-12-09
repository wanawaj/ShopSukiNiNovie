<?php
declare(strict_types=1);
require_once __DIR__.'/database.php';

function paymongo_secret():string{return trim((string)(getenv('PAYMONGO_SECRET_KEY')?:''));}
function paymongo_webhook_secret():string{return trim((string)(getenv('PAYMONGO_WEBHOOK_SECRET')?:''));}
function paymongo_is_configured():bool{return paymongo_secret()!==''&&paymongo_webhook_secret()!==''&&function_exists('curl_init');}
function paymongo_is_live():bool{return str_starts_with(paymongo_secret(),'sk_live_');}
function paymongo_request(string $method,string $path,?array $body=null,?string $idempotencyKey=null):array{
 $secret=paymongo_secret();if($secret===''||!function_exists('curl_init'))throw new RuntimeException('PayMongo is not configured on the server.');
 $headers=['Accept: application/json','Content-Type: application/json'];if($idempotencyKey!==null)$headers[]='Idempotency-Key: '.$idempotencyKey;
 $curl=curl_init('https://api.paymongo.com/v2'.(str_starts_with($path,'/')?$path:'/'. $path));curl_setopt_array($curl,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_CUSTOMREQUEST=>strtoupper($method),CURLOPT_USERPWD=>$secret.':',CURLOPT_HTTPAUTH=>CURLAUTH_BASIC,CURLOPT_HTTPHEADER=>$headers,CURLOPT_CONNECTTIMEOUT=>8,CURLOPT_TIMEOUT=>25,CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_SSL_VERIFYHOST=>2]);if($body!==null)curl_setopt($curl,CURLOPT_POSTFIELDS,json_encode($body,JSON_UNESCAPED_SLASHES|JSON_UNESCAPED_UNICODE));$raw=curl_exec($curl);$status=(int)curl_getinfo($curl,CURLINFO_HTTP_CODE);$curlError=curl_error($curl);curl_close($curl);if($raw===false)throw new RuntimeException('Could not reach PayMongo: '.$curlError);$data=json_decode((string)$raw,true);if(!is_array($data))throw new RuntimeException('PayMongo returned an invalid response.');if($status<200||$status>=300){$message=(string)($data['errors'][0]['detail']??$data['errors'][0]['code']??'Payment provider rejected the request.');throw new RuntimeException('PayMongo: '.mb_substr($message,0,240));}return$data;
}

function paymongo_checkout_url(array $order,array $items):array{
 $orderId=(string)$order['id'];$orderNumber='SS-'.$orderId;$base=rtrim((string)(getenv('APP_BASE_URL')?:'http://localhost:5180'),'/');if(paymongo_is_live()&&!str_starts_with($base,'https://'))throw new RuntimeException('Live GCash payments require APP_BASE_URL to use HTTPS.');
 $attributes=['line_items'=>[['name'=>'ShopSuki order '.$orderNumber,'amount'=>(int)round((float)$order['total']*100),'currency'=>'PHP','quantity'=>1]],'payment_method_types'=>['gcash'],'success_url'=>$base.'/order-confirmation?order='.rawurlencode($orderNumber).'&payment=return','cancel_url'=>$base.'/order-confirmation?order='.rawurlencode($orderNumber).'&payment=cancelled','reference_number'=>$orderNumber,'description'=>'ShopSukiNiNovie grocery order '.$orderNumber,'metadata'=>['order_id'=>$orderId,'customer_id'=>(string)$order['user_id']],'send_email_receipt'=>false];
 $createKey='shopsuki-checkout-'.$orderNumber;
 return paymongo_request('POST','/checkout_sessions',['data'=>['attributes'=>$attributes]],$createKey);
}

function paymongo_apply_status(PDO $pdo,int $orderId,string $status,?string $providerId=null):void{
 if(!in_array($status,['Pending','Paid','Failed','Expired','Refunded'],true))throw new RuntimeException('Unsupported payment status from PayMongo.');$pdo->beginTransaction();try{$q=$pdo->prepare('SELECT status,payment_status FROM orders WHERE id=? FOR UPDATE');$q->execute([$orderId]);$order=$q->fetch();if(!$order)throw new RuntimeException('The linked order no longer exists.');if($order['payment_status']==='Paid'&&$status!=='Refunded'){$pdo->commit();return;}
  if($status==='Expired'&&$order['status']!=='Cancelled'){
   if(in_array($order['status'],['Ready for Delivery','Out for Delivery','Delivered'],true))throw new RuntimeException('A payment request cannot expire after dispatch has started.');
   $items=$pdo->prepare('SELECT product_id,quantity FROM order_items WHERE order_id=? AND product_id IS NOT NULL');$items->execute([$orderId]);$stock=$pdo->prepare('SELECT stock FROM products WHERE id=? FOR UPDATE');$restore=$pdo->prepare('UPDATE products SET stock=stock+? WHERE id=?');$log=$pdo->prepare("INSERT INTO inventory_logs(product_id,order_id,changed_by,change_type,quantity,stock_before,stock_after,note) VALUES(?,?,NULL,'payment_expired_restore',?,?,?,?)");foreach($items->fetchAll() as $item){$productId=(int)$item['product_id'];$qty=(int)$item['quantity'];$stock->execute([$productId]);$before=$stock->fetchColumn();if($before===false)continue;$before=(int)$before;$restore->execute([$qty,$productId]);$log->execute([$productId,$orderId,$qty,$before,$before+$qty,'Stock restored after GCash payment request expired.']);}
   $pdo->prepare("UPDATE orders SET status='Cancelled',payment_status='Expired' WHERE id=?")->execute([$orderId]);$pdo->prepare("INSERT INTO order_status_history(order_id,status,changed_by,note) VALUES(?,'Cancelled',NULL,'GCash payment request expired; order cancelled and reserved stock restored.')")->execute([$orderId]);
  }else $pdo->prepare('UPDATE orders SET payment_status=? WHERE id=?')->execute([$status,$orderId]);
  $pdo->prepare("UPDATE payments SET status=?,provider_transaction_id=COALESCE(?,provider_transaction_id),verified_at=IF(?='Paid',CURRENT_TIMESTAMP,verified_at),expired_at=IF(?='Expired',CURRENT_TIMESTAMP,expired_at) WHERE order_id=?")->execute([$status,$providerId,$status,$status,$orderId]);$pdo->commit();
 }catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();throw$e;}
}

function paymongo_sync_order(PDO $pdo,int $orderId,int $userId):array{
 $q=$pdo->prepare('SELECT o.id,o.total,o.payment_method,o.payment_status,p.checkout_session_id,p.checkout_url,p.reference,p.provider_transaction_id,p.status AS transaction_status FROM orders o JOIN payments p ON p.order_id=o.id WHERE o.id=? AND o.user_id=?');$q->execute([$orderId,$userId]);$row=$q->fetch();if(!$row)throw new RuntimeException('Order payment was not found.');
 if($row['payment_method']!=='GCash'||!$row['checkout_session_id'])return['paymentStatus'=>$row['payment_status'],'paymentReference'=>$row['reference'],'checkoutUrl'=>null];
 $response=paymongo_request('GET','/checkout_sessions/'.rawurlencode($row['checkout_session_id']));$session=$response['data']??[];$attrs=$session['attributes']??[];$orderRef='SS-'.$orderId;
 if(($session['id']??'')!==$row['checkout_session_id']||($attrs['reference_number']??'')!==$orderRef)throw new RuntimeException('PayMongo returned a session that does not match this order.');
 $paid=null;$lastPayment=null;foreach(($attrs['payments']??[]) as $payment){$paymentAttrs=$payment['attributes']??[];$lastPayment=['id'=>$payment['id']??null,'status'=>$paymentAttrs['status']??'','amount'=>$paymentAttrs['amount']??null,'currency'=>$paymentAttrs['currency']??''];if(($paymentAttrs['status']??'')==='paid'){$paid=$lastPayment;break;}}
 $newStatus=(string)$row['payment_status'];if($paid){$expected=(int)round((float)$row['total']*100);if(strtoupper((string)$paid['currency'])!=='PHP'||(int)$paid['amount']!==$expected)throw new RuntimeException('The verified GCash payment amount does not match the order total.');$newStatus='Paid';}elseif(($attrs['status']??'')==='expired')$newStatus='Expired';elseif(($lastPayment['status']??'')==='failed')$newStatus='Failed';
 if($newStatus!==$row['payment_status'])paymongo_apply_status($pdo,$orderId,$newStatus,$paid['id']??null);
 return['paymentStatus'=>$newStatus,'paymentReference'=>$row['reference'],'checkoutUrl'=>($attrs['status']??'')==='active'?$row['checkout_url']:null,'gatewayTransactionId'=>$paid['id']??$row['provider_transaction_id']];
}
