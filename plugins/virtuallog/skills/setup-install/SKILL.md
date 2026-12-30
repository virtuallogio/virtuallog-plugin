---
name: setup-install
description: How to install VirtualLog in an AWS account and set it up. Use when someone wants to install VirtualLog, choose between the Simple and Advanced install, fill in its CloudFormation parameters, estimate its AWS costs, add a domain or HTTPS, sign in for the first time, or connect Claude to it.
---

# Install VirtualLog

VirtualLog runs in the customer's own AWS account, from CloudFormation
templates. Every parameter, with its allowed values, its default and whether
Launch Stack fills it in, is in
[references/parameters.md](references/parameters.md). Read it before you
recommend a value.

## Rules

- **The license key stays out of the chat.** The parameter `ApiKey` holds it.
  Never ask for it. The Launch Stack link contains the key too, so don't ask
  for the link either, and don't put the key in a command or a file.
- **Change nothing in AWS without the customer's approval.** Reading is fine:
  the state of a stack, its events, its outputs. Before you create, update or
  delete anything, name the action, the account and the region, and wait for a
  yes. One approval covers one action.
- **Deleting the Simple stack deletes the logs**, with the users, the API keys
  and the settings. Say so before anyone chooses Simple, and again before
  anyone deletes that stack.
- **A new registration changes the license key.** A running install then stops
  passing its license check, until its stack is updated with the new key. Don't
  send anyone who already has an install through **Set up your account** again.

## 1. Choose the install

| | Simple | Advanced |
| - | - | - |
| Stacks | One | Two: the foundation, then the application |
| Network, OpenSearch, load balancer | Creates them all | Creates them, or uses the customer's own |
| Deleting it | Deletes the logs | The application can be deleted and launched again without losing anything. The foundation keeps the logs, the users and the settings |
| HTTPS | A certificate and a DNS record made by the customer | Can also create both, with a domain in Route 53 |

Simple suits a first try. Recommend Advanced when the logs must outlive the
stack, or when the customer has a VPC, an OpenSearch server or a load balancer
to use.

Ask only what you can't find out: how many logs a day (in GB), how long to keep
them, whether it is a test or production, and which domain to use. VirtualLog
doesn't delete old logs, so the storage has to hold them all.

## 2. Say what it costs

AWS bills these to the customer every month, on every plan:

| Setup | AWS costs per month | OpenSearch |
| - | - | - |
| Small | about $85 | 1 node, `t3.small.search`, 20 GB |
| Medium | about $130 | 1 node, `t3.medium.search`, 100 GB |
| Default | about $205 | 2 nodes, `t3.medium.search`, 100 GB each |

These are estimates at on-demand prices in Frankfurt in December 2026, before
taxes. Data transfer and other usage that grows with the logs are extra, and
prices differ between regions. For any other size, say that it is not in this
table and look up the prices.

One node stores the logs once. Two nodes keep a full copy on the second one,
from version 1.2.1, so losing a node doesn't lose the logs. Say this when the
customer chooses between them.

The VirtualLog license is separate. Its current prices are at
https://virtuallog.io/pricing.

## 3. Launch

1. The customer subscribes on AWS Marketplace, clicks **Set up your account**
   and registers. The page then shows **Launch Stack**, with the license and
   the key filled in. The steps with every click:
   https://virtuallog.io/getting-started
2. For HTTPS, prepare the certificate or the hosted zone first: see step 4.
3. The customer clicks **Launch Stack**, checks the region at the top of the
   AWS console, and changes only the parameters you agreed on. The ones that
   Launch Stack filled in stay as they are.
4. **Simple** takes about 15 minutes. For **Advanced**, launch the foundation
   and wait until it is complete, then launch the application with the same
   `EnvironmentName`.
5. The address is the output `Endpoint` of the Simple stack or of the
   foundation. With their own certificate, the customer uses the name that the
   certificate covers.

If a launch fails, read the events of the stack and start from the first
failure. The later ones usually follow from it.

## 4. Domain and HTTPS

Without a certificate, passwords, API keys and logs travel unencrypted. Use
HTTPS for anything beyond a quick test. AI apps connect only over HTTPS.

**Simple:** request a public certificate in AWS Certificate Manager, in the
region of the stack, and wait until it is issued. Put its ARN in
`CertificateArn`. After the launch, create a CNAME record from the name to the
output `NLBEndpoint`. Port 80 is closed, with no redirect.

**Advanced**, with its own load balancer, one of:

- `DomainName` and `HostedZoneId`: the domain is in Route 53, in the same
  account. The foundation creates the DNS record and the certificate.
- `DomainName` and `CertificateArn`: the DNS is somewhere else. Create the
  record shown in the output `DnsRecordToCreate`.

Port 80 only redirects, and logs sent there are lost, because applications don't
repeat a `POST` after a redirect. They have to use the `https://` address.

A running install can get a certificate later, with a stack update that changes
only these parameters and keeps the template. Its old `http://` address then stops accepting logs.

## 5. First sign-in

Open the address and sign in with the user `admin` and the password `admin`.
They are the same for every new install, so the customer changes the password at
once, in the browser. Don't ask for the new one.

To send logs next, use the skill `integrate-app`.

## 6. Connect Claude

It needs the Enterprise plan or its trial, version 1.2.0 or later, and HTTPS.

1. An administrator opens **Settings → AI Apps**, turns the connections on and
   allows Claude.
2. Copy the address from that page. It ends in `/virtuallog-mcp`.
3. In Claude Code, run `/plugin configure virtuallog` and paste the address. Then run `/mcp`, choose `virtuallog`, sign in and click **Allow**.

For Claude on the web and the other AI apps, follow
https://virtuallog.io/connect-an-ai-app.

Before they turn it on, tell them that what Claude reads, log content included,
is sent to Anthropic.
