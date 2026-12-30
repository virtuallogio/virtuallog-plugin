# VirtualLog plugin for Claude

Install [VirtualLog](https://virtuallog.io) in your AWS account and send it logs
from your application.

In Claude Code:

```
/plugin marketplace add virtuallogio/virtuallog-plugin
/plugin install virtuallog@virtuallog
```

What the plugin does and what it needs:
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
