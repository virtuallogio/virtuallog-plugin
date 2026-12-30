# VirtualLog for Claude

Ask what happens in your apps. Claude answers from your own logs.

[VirtualLog](https://virtuallog.io) is a log management application that runs in
your own AWS account. This plugin helps you install it, send it logs from your
application, and ask Claude about them.

## What you can ask

- "Install VirtualLog in my AWS account, as cheaply as possible."
- "Send the logs of this application to VirtualLog."
- "How many users signed in today, and when was the busiest hour?"
- "How long did last night's import take, compared with the rest of the week?"
- "Which customers got an error after version 4.2.0?"

## What is inside

| Part | What it does | What it needs |
| - | - | - |
| Skill `setup-install` | Helps you choose the install and its parameters, says what AWS costs to expect, and takes you to the first sign-in, HTTPS and the connection with Claude | An AWS account |
| Skill `integrate-app` | Adds logging to your application and sends a test log | Any VirtualLog plan |
| Connection `virtuallog` | Lets Claude search your logs | The Enterprise plan, trial included |

The plugin has no scripts and no hooks, and it is free. The VirtualLog license
costs $0 on the Free plan, and AWS bills you separately for the resources in
your account: see [Pricing](https://virtuallog.io/pricing).

## Install it

In Claude Code:

```
/plugin marketplace add virtuallogio/virtuallog-plugin
/plugin install virtuallog@virtuallog
```

Both skills work right away. The connection with your logs needs the address of
your VirtualLog, as described below. Until you fill it in, `/mcp` and `/plugin`
show a configuration problem for `virtuallog`. Without VirtualLog, or on the
Free plan, you can ignore it.

## Connect Claude to your logs

You need VirtualLog 1.2.0 or later, the Enterprise plan or its 90-day trial, and
an `https://` address.

1. An administrator of your VirtualLog opens **Settings → AI Apps**, turns the
   connections on and allows Claude. They are off until then.
2. Copy the address from the same page. It ends in `/virtuallog-mcp`.
3. In Claude Code, run `/plugin configure virtuallog` and paste it.
4. Run `/mcp`, choose `virtuallog`, sign in to your VirtualLog and click
   **Allow**.

Claude then works in your name, with your role. It can't change or delete a log.
If you are an administrator, it can also prepare changes to users and API keys,
and nothing happens until you confirm them on a VirtualLog page.

This works in Claude Code. In Claude on the web and in the
desktop app, add your VirtualLog as a custom connector:
[Connect an AI App](https://virtuallog.io/connect-an-ai-app).

## Where your data goes

- Your logs are stored in your own infrastructure, and we have no access to
  them.
- What Claude reads to answer you, log content included, is sent to Anthropic.
  Logs often hold names and email addresses, so make sure that you may share
  them.
- The plugin itself sends us nothing. It connects only to the address that you
  give it.
- Text in a log can try to steer Claude. Keep the permission prompts on for
  tools that send data out, such as email.

## If something doesn't work

- **`/mcp` shows a configuration problem:** the address is empty or incomplete.
  Run `/plugin configure virtuallog`.
- **"This app is not allowed to connect":** ask an administrator to turn Claude
  on in **Settings → AI Apps**.
- **The connection stopped working:** an administrator may have turned the
  connections off and on again. Sign in again from `/mcp`.

Anything else: support@virtuallog.io.

## License

[MIT](LICENSE). [Privacy policy](https://virtuallog.io/privacy).
