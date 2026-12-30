# VirtualLog plugin for Claude

Install [VirtualLog](https://virtuallog.io) in your AWS account, send it logs
from your application and ask Claude about them.

In Claude Code:

```
/plugin marketplace add virtuallogio/virtuallog-plugin
/plugin install virtuallog@virtuallog
```

What the plugin does, what it needs and where your data goes:
[plugins/virtuallog/README.md](plugins/virtuallog/README.md).

## For contributors

The folder `plugins/virtuallog` is the plugin. `tests` compares its list of
installation parameters with the CloudFormation templates that customers use:

```
npm ci
npm test
claude plugin validate plugins/virtuallog --profile directory --strict
```

## License

[MIT](LICENSE)
