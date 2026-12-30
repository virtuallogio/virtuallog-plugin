---
name: integrate-app
description: How to send an application's logs to VirtualLog. Use when someone wants to add VirtualLog to an application, a script or a job, send logs from a web page, choose what to log, or check that a test log arrives.
---

# Send logs from an application to VirtualLog

The code to start from is in
[references/examples.md](references/examples.md). It comes from a small working
application: https://github.com/virtuallogio/virtuallog-sample-todo

## Rules

- **The key stays out of the chat.** The customer makes it and puts it in the
  configuration of the application. Never ask for it, print it, open the file
  that holds it, or load that file in a command of your own.
- **Only the role `INGESTION`.** It can send logs and can't read them. A key in
  a web page or a mobile app is public: anyone who opens it can copy the key
  and send false logs, enough of them to fill the disk. Never put a key with
  another role there.
- **One key for each application**, and one for its server and another for its
  pages. If someone misuses the public one, the customer deletes it, and the
  other applications and the server keep sending logs.
- **Logging never breaks the application.** A log that can't be sent must not
  fail a request or slow it down.
- **Don't read the customer's logs.** This skill sends logs. From VirtualLog it
  needs at most the names and types of the fields.
- **No secrets in logs:** no passwords, tokens or card numbers. Log personal
  data only when it is needed to find something later.

## 1. Look at the application

Find out what it is written in, whether it has a server, where it knows the
signed-in user, and whether it already has a logger. If it has one, add
VirtualLog to it and leave the calls as they are. Don't add a second one.

## 2. The address and the keys

1. The address is the output `Endpoint` of the CloudFormation stack, or the
   customer's own domain, followed by `/logs`.
2. The customer opens **Settings → API Keys** in VirtualLog, clicks **Create API
   Key**, gives the key the name of the application and chooses the role
   `INGESTION`. A web application with a server needs two: `my-shop server` and
   `my-shop browser`. Each key is shown only once.
3. The customer puts them in the environment of the application:

   ```
   VIRTUALLOG_ENDPOINT=https://logs.example.com/logs
   VIRTUALLOG_API_KEY=
   ```

   For the pages, use the prefix that makes a variable public in the build tool
   of the application, such as `VITE_` or `NEXT_PUBLIC_`:

   ```
   VITE_VIRTUALLOG_ENDPOINT=https://logs.example.com/logs
   VITE_VIRTUALLOG_API_KEY=
   ```

   Never give the server's key a public name. Add the names, without values, to
   the example file of the project. Check that the real file is ignored by Git.
   The build tool puts the public ones in the page, so make sure that it reads
   this file, and build again after a change.

Without them, the application keeps working and only prints its logs.

### From a web page

The page sends its logs straight to VirtualLog, not through the application's
server. They arrive even when that server doesn't answer, which is when they
matter most. Log that case too, because the server can't.

It needs:

- VirtualLog 1.1.2 or later.
- An address that the visitors' browsers can reach.
- HTTPS on VirtualLog, if the page is on HTTPS. Browsers block requests from an
  `https://` page to an `http://` address.
- The address in `connect-src`, if the page has a Content Security Policy.

If the browsers can't reach VirtualLog, or the customer doesn't want a public
key, send the logs through the application's own server, as in
[references/examples.md](references/examples.md#through-the-server). Say what
that costs: the logs written while the server is down are lost.

## 3. The format

`POST` a JSON object, or an array of them, with the headers
`content-type: application/json` and `x-api-key`. No field is required, and
every field can be used as a filter. Use these names, so that all the logs of
the customer look the same:

| Field | Value |
| - | - |
| `level` | `debug`, `info`, `warn` or `error` |
| `message` | What happened, always in the same words: `Order paid` |
| `timestamp` | When it happened, `new Date().toISOString()` |
| `app` | The name of the application |
| `module` | The part of it, such as `server`, `client` or `import` |
| `sessionId` | The visit that the log belongs to |
| `userName` | The signed-in user |
| `duration` | For something that took time: a number, in milliseconds |
| `errorMessage` | The text of the error |

Anything else goes in a field of its own: `orderId`, `status`, `version`.

Don't name a field `id`. VirtualLog uses it as the identifier of the log, and a
second log with the same `id` replaces the first. Write `orderId` instead.

VirtualLog filters by exact values. A message with a value inside, such as
`Order 1042 paid`, is different every time and can't be counted. Write the
message `Order paid` and the field `orderId`.

VirtualLog orders logs by the time when it receives them, so send each one as it
happens.

### One type for each field

A field needs the same type in all the applications that send to this
VirtualLog. If `duration` is a number everywhere and one application sends the
text `412 ms`, that log is stored, but it can't be filtered or counted by
`duration`. Once a field is stored as an object, VirtualLog refuses every log
where it is a text or a number.

That is why the text of an error goes in `errorMessage`. The field `error` stays
free for an object, with `code`, `message` and `stack`, if the customer wants to
send one.

Before you choose the fields, look at the ones that already exist:

- **If Claude already has VirtualLog's tool `list_attributes`,** call it with a
  `start` months back, because it covers only the last 24 hours by default. It
  returns the names of the fields and their types, not the logs. `error.code` in
  the list means that `error` is an object.
- **If not,** ask the customer whether other applications already send logs. If
  they do, the customer looks at the fields in **Search**. Don't ask for the
  tool to be installed: this skill works without it.

If a field already exists, send it with the same type, or use another name.

## 4. `sessionId`

It joins everything that happened in one visit, in the browser and on the
server.

- The page makes a random `sessionId`, keeps it in `sessionStorage`, adds it to
  its logs and sends it in the header `x-session-id` with each request to the
  application's own server. If that server is on another address, its
  cross-origin rule has to allow the header.
- The server accepts only the expected format and adds it to its own logs.

`userName` is added by the page after sign-in, and by the server from its own
session. A page can write any name in its logs. What has to be certain, such as
who paid, is logged by the server.

`sessionId` is not the access token or the session cookie. Never log those.

## 5. What to log

Start with what someone will ask about later:

| To find out | Log this |
| - | - |
| Who uses the application, and when | One log for each sign-in |
| What people do | One log for each important action, such as `Order paid` |
| How long a process takes | One log when it ends, with `duration` |
| What failed, and for whom | One `error` log, with the user and `errorMessage` |
| What a release changed | One log at each release, with `version` |

For a process, write a single log at its end, also when it fails, with
`duration` as a number in milliseconds: `742000`, not `"12 min"`. Then Claude,
or anyone who searches, can tell how long it takes.

Propose the list for this application and let the customer choose before you
change many files.

## 6. Send a test log

1. Start the application and do something that writes a log. Send it from the
   application, not with a separate command, so that you test what will run. In
   a web application, send one from the page and one from the server. Make one
   of them an `error` log.
2. VirtualLog answers `201` with `{"status":"success","count":1}`. Otherwise:

   | Answer | Cause |
   | - | - |
   | `207` | A log was refused, and `rejected` says why. Usually one of its fields is already stored as an object: see "One type for each field" in step 3 |
   | `401` | The header `x-api-key` is missing |
   | `403` | The key is wrong, was deleted, or has the role `READ_ONLY` |
   | `413` | The request is larger than 6 MB |
   | `415` | The `content-type` is not `application/json` |
   | `503` | VirtualLog can't reach its storage |
   | No answer | The address is wrong, or uses `http://` where the install has HTTPS |
   | Blocked by the browser | See "From a web page" in step 2 |

3. Check that it arrived, with its `sessionId`: the same one for the page and
   the server. The customer opens **Search** in VirtualLog, where the log shows
   up within a second or two.

Finish by saying what is logged now, and where.
