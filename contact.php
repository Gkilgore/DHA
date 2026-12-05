<?php
// Replace contact@example.com with your real receiving email address
$receiving_email_address = 'Dylan@dhacontracting.com';

if (file_exists($php_email_form = 'php-email-form.php')) {
  include($php_email_form);
} else {
  die('Unable to load the "PHP Email Form" Library!');
}

$contact = new PHP_Email_Form;
$contact->ajax = true;

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
  http_response_code(405);
  die('Invalid request method.');
}

// Reject malformed submissions before invoking the mail library.
$reject = static function ($status, $message, $reason) {
  error_log('DHA contact form: ' . $reason);
  http_response_code($status);
  exit($message);
};

foreach (array('name', 'email', 'organization', 'project_type', 'message', 'website') as $field) {
  if (isset($_POST[$field]) && !is_string($_POST[$field])) {
    $reject(422, 'Invalid form submission.', 'invalid field type');
  }
}
if (trim($_POST['website'] ?? '') !== '') {
  error_log('DHA contact form: honeypot triggered');
  exit('OK');
}

// Basic required field validation and sanitization
$name = trim($_POST['name'] ?? '');
$email = filter_var($_POST['email'] ?? '', FILTER_VALIDATE_EMAIL);
$organization = trim($_POST['organization'] ?? '');
$project_type = trim($_POST['project_type'] ?? '');
$message = trim($_POST['message'] ?? '');

if (strlen($name) > 200 || strlen($_POST['email'] ?? '') > 254 ||
    strlen($organization) > 250 || strlen($project_type) > 100 ||
    strlen($message) > 10000 || preg_match('/[\\r\\n\\x00]/', $name . $organization)) {
  $reject(422, 'Please shorten or correct the form fields.', 'invalid field length or header characters');
}

$allowed_project_types = array(
  'Scoreboard',
  'Videoboard',
  'Stadium Lights',
  'Msg Center',
  'Repair/Service',
  'Scoreboard Rentals',
  'New Structure',
  'Other Installation'
);

if ($name === '' || $organization === '' || $project_type === '' || $message === '') {
  http_response_code(422);
  die('All fields are required.');
}

if (!$email) {
  http_response_code(422);
  die('Please provide a valid email address.');
}

if (!in_array($project_type, $allowed_project_types, true)) {
  http_response_code(422);
  die('Invalid project type provided.');
}

if (strlen($message) < 10) {
  http_response_code(422);
  die('Message is too short.');
}

// Store only timestamps and hashed identifiers in a private, bounded local file.
// Use the direct peer address rather than trusting client-supplied proxy headers.
$ip = $_SERVER['REMOTE_ADDR'] ?? '';
$ipKey = hash('sha256', $ip);
$duplicateKey = hash('sha256', strtolower($email) . "\\n" .
  strtolower($organization) . "\\n" . $project_type . "\\n" .
  preg_replace('/\\s+/', ' ', strtolower($message)));
$stateDir = rtrim(sys_get_temp_dir(), DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR .
  'dha-contact-' . hash('sha256', __DIR__);
if (!is_dir($stateDir)) {
  @mkdir($stateDir, 0700);
}
$state = false;
if (is_dir($stateDir) && !is_link($stateDir) && (fileperms($stateDir) & 0077) === 0) {
  $statePath = $stateDir . DIRECTORY_SEPARATOR . 'limits.json';
  if (!is_link($statePath)) {
    $state = @fopen($statePath, 'c+');
  }
}
if ($state && flock($state, LOCK_EX)) {
  $now = time();
  $raw = stream_get_contents($state, 2000000);
  $records = json_decode($raw, true);
  if (!is_array($records)) {
    $records = array();
  }
  $records = array_values(array_filter($records, static function ($record) use ($now) {
    return is_array($record) && isset($record['time'], $record['ip'], $record['key']) &&
      $record['time'] > $now - 3600;
  }));
  $attempts = 0;
  $duplicate = false;
  foreach ($records as $record) {
    if ($record['ip'] === $ipKey && $record['time'] > $now - 600) {
      $attempts++;
    }
    if ($record['key'] === $duplicateKey) {
      $duplicate = true;
    }
  }
  if ($duplicate || ($ip !== '' && $attempts >= 5)) {
    flock($state, LOCK_UN);
    fclose($state);
    if ($duplicate) {
      $reject(429, 'This inquiry was recently submitted. Please try again later.', 'duplicate submission');
    }
    header('Retry-After: 600');
    $reject(429, 'Too many submissions. Please try again later.', 'rate limit');
  }
  $records[] = array('time' => $now, 'ip' => $ipKey, 'key' => $duplicateKey);
  $records = array_slice($records, -5000);
  $encoded = json_encode($records);
  rewind($state);
  if (!ftruncate($state, 0) || fwrite($state, $encoded) !== strlen($encoded) || !fflush($state)) {
    error_log('DHA contact form: unable to persist rate limit state');
  }
  flock($state, LOCK_UN);
  fclose($state);
} else {
  if ($state) {
    fclose($state);
  }
  // Fail open to avoid losing legitimate inquiries on restrictive shared hosting.
  error_log('DHA contact form: rate limit storage unavailable');
}

$contact->to = $receiving_email_address;
$contact->from_name = filter_var($name, FILTER_SANITIZE_FULL_SPECIAL_CHARS);
$contact->from_email = $email;
$contact->subject = 'DHA Website Contact ' . filter_var($organization, FILTER_SANITIZE_FULL_SPECIAL_CHARS);

// Uncomment below code if you want to use SMTP to send emails. You need to enter your correct SMTP credentials
/*
  $contact->smtp = array(
    'host' => 'example.com',
    'username' => 'example',
    'password' => 'pass',
    'port' => '587'
  );
  */ 

$contact->add_message($name, 'From');
$contact->add_message($email, 'Email');
$contact->add_message($organization, 'Organization / Company Name');
$contact->add_message($project_type, 'Project Type');
$contact->add_message($message, 'Message', 10);

// Honeypot for basic bot detection
$contact->honeypot = trim($_POST['website'] ?? '');

// Consistent CC/BCC handling
$default_cc = array('kilgore@dhacontracting.com');
$env_cc = getenv('CONTACT_FORM_CC');
$env_bcc = getenv('CONTACT_FORM_BCC');

$prepare_recipients = static function ($recipients) {
  $emails = array();

  foreach ((array) $recipients as $recipient) {
    $recipient = trim($recipient);
    if ($recipient === '') {
      continue;
    }

    $validated = filter_var($recipient, FILTER_VALIDATE_EMAIL);
    if ($validated) {
      $emails[] = $validated;
    }
  }

  return array_values(array_unique($emails));
};

$contact->cc = $prepare_recipients(array_merge($default_cc, $env_cc ? explode(',', $env_cc) : array()));
$contact->bcc = $prepare_recipients($env_bcc ? explode(',', $env_bcc) : array());

$result = $contact->send();
// Allow a retry when the mailer reports failure.
if (trim($result) !== 'OK' && isset($statePath, $now) && !is_link($statePath)) {
  $retryState = @fopen($statePath, 'r+');
  if ($retryState && flock($retryState, LOCK_EX)) {
    $retryRecords = json_decode(stream_get_contents($retryState, 2000000), true);
    if (is_array($retryRecords)) {
      $retryRecords = array_values(array_filter($retryRecords, static function ($record) use ($duplicateKey, $now) {
        return !isset($record['key'], $record['time']) ||
          $record['key'] !== $duplicateKey || $record['time'] !== $now;
      }));
      rewind($retryState);
      ftruncate($retryState, 0);
      fwrite($retryState, json_encode($retryRecords));
      fflush($retryState);
    }
    flock($retryState, LOCK_UN);
  }
  if ($retryState) {
    fclose($retryState);
  }
}
echo $result;
