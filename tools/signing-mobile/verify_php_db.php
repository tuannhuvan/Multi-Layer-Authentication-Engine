<?php
// XAMPP's real PHP/mysqli connector; no phpMyAdmin browser-login claim is implied.
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
$private = getenv('LOCALAPPDATA') . '/AuthShield-Signing-Mobile-Staging';
$settings = json_decode(file_get_contents($private . '/database.json'), true, 512, JSON_THROW_ON_ERROR);
if ($settings['port'] !== 13326 || $settings['schema'] !== 'authshield_staging') throw new RuntimeException('Refusing non-signing/mobile staging database');
$cfg = [];
require $settings['phpMyAdminDirectory'] . '/config.inc.php';
$server = $cfg['Servers'][1] ?? [];
if (($server['host'] ?? '') !== '127.0.0.1' || ($server['port'] ?? '') !== '13326'
    || ($server['auth_type'] ?? '') !== 'cookie' || ($server['AllowNoPassword'] ?? true) !== false
    || ($server['only_db'] ?? []) !== ['authshield_staging']) {
    throw new RuntimeException('Private phpMyAdmin configuration identity mismatch');
}
$db = new mysqli('127.0.0.1', $settings['appUser'], $settings['appPassword'], 'authshield_staging', 13326);
$db->set_charset('utf8mb4');
$identity = $db->query('SELECT @@port AS port,@@datadir AS datadir,DATABASE() AS schema_name')->fetch_assoc();
if ((int)$identity['port'] !== 13326 || strcasecmp(rtrim(str_replace('\\','/',$identity['datadir']),'/'),str_replace('\\','/',$settings['dataDirectory'])) !== 0 || $identity['schema_name'] !== 'authshield_staging') throw new RuntimeException('Database identity mismatch');
$tables = (int)$db->query("SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema='authshield_staging'")->fetch_assoc()['n'];
$materials = (int)$db->query('SELECT COUNT(*) AS n FROM lms_materials')->fetch_assoc()['n'];
echo json_encode(['connector'=>'XAMPP PHP mysqli','verifiedPort'=>13326,'schema'=>'authshield_staging','visibleTables'=>$tables,'persistedMaterials'=>$materials,'phpMyAdminConfiguredPort'=>13326,'phpMyAdminAuth'=>'cookie','phpMyAdminOnlyBusinessSchema'=>'authshield_staging','browserLoginVerified'=>false,'passed'=>true],JSON_UNESCAPED_UNICODE|JSON_PRETTY_PRINT),PHP_EOL;
$db->close();
