# VirtualLog for Claude

Two skills that help you install VirtualLog and send it logs from your
application.

[VirtualLog](https://virtuallog.io) is a log management application that runs in
your own AWS account.

## What you can ask

- "Install VirtualLog in my AWS account, as cheaply as possible."
- "Which install do I need for 5 GB of logs a day?"
- "Send the logs of this application to VirtualLog."
- "What should this application log?"

## What is inside

| Part | What it does | What it needs |
| - | - | - |
| Skill `setup-install` | Helps you choose the install and its parameters, says what AWS costs to expect, and takes you to the first sign-in and HTTPS | An AWS account |
| Skill `integrate-app` | Adds logging to your application and sends a test log | Any VirtualLog plan |

The plugin has no scripts and no hooks, and it is free. The VirtualLog license
costs $0 on the Free plan, and AWS bills you separately for the resources in
your account: see [Pricing](https://virtuallog.io/pricing).

## Install it

In Claude Code:

```
/plugin marketplace add virtuallogio/virtuallog-plugin
/plugin install virtuallog@virtuallog
```

## Your logs

The plugin has nothing to do with the logs that you already have: the skills
don't read them, and the plugin sends us nothing.

To ask Claude about your logs, connect it to your VirtualLog. That is separate
from this plugin: [Connect an AI App](https://virtuallog.io/connect-an-ai-app).

## If something doesn't work

- **Claude doesn't use a skill:** run `/plugin` and check that `virtuallog` is
  enabled, then call the skill by name: `/virtuallog:setup-install` or
  `/virtuallog:integrate-app`.
- **A log doesn't arrive:** ask Claude "Why doesn't my test log arrive?". The
  skill `integrate-app` knows what each answer from VirtualLog means.

Questions and security reports: support@virtuallog.io.

## License

[MIT](LICENSE). [Privacy policy](https://virtuallog.io/privacy).
