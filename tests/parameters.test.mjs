// Compares the parameters listed in the skill `setup-install` with the
// CloudFormation templates that customers use: names, order, defaults and
// allowed values. It reads the templates from their public address, so it
// needs the network and fails without it.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { parse } from 'yaml'

const TEMPLATES = 'https://virtuallog-templates.s3.eu-central-1.amazonaws.com'
const REFERENCE = new URL(
  '../plugins/virtuallog/skills/setup-install/references/parameters.md',
  import.meta.url,
)

// Heading in parameters.md -> template
const SECTIONS = {
  Simple: 'virtuallog-simple.yaml',
  'Advanced: foundation': 'virtuallog-foundation.yaml',
  'Advanced: application': 'virtuallog-app.yaml',
}

// The words of the reference for each pattern in the templates. A new or a
// changed pattern is not found here, so the test fails until the words are
// checked again.
const PATTERNS = {
  '^arn:aws:sns:[^:]+:[0-9]+:virtuallog-deploy-.+$':
    'ARN of an SNS topic `virtuallog-deploy-…`',
  '^[a-z][a-z0-9-]*\\.(nano|micro|small|medium|large|xlarge|[1-9][0-9]*xlarge)\\.search$':
    'An OpenSearch instance type, `<family>.<size>.search`',
  '^[a-z][a-z0-9-]{1,22}$':
    '2 to 23 lowercase letters, digits and hyphens, starting with a letter',
  '^$|^vpc-[0-9a-f]{8,17}$': 'A VPC ID',
  '^$|^([0-9]{1,3}\\.){3}[0-9]{1,3}/[0-9]{1,2}$':
    'An IPv4 range, such as `10.20.0.0/16`',
  '^$|^subnet-[0-9a-f]{8,17}$': 'A subnet ID',
  '^$|^[a-z0-9][a-z0-9.-]+[a-z0-9](:[0-9]{1,5})?$':
    'A host name without `https://`, optionally with a port',
  '^$|^arn:aws[a-z-]*:es:[a-z0-9-]+:[0-9]{12}:domain/[a-z][a-z0-9-]{2,27}$':
    'ARN of an Amazon OpenSearch Service domain',
  '^$|^arn:aws[a-z-]*:secretsmanager:[a-z0-9-]+:[0-9]{12}:secret:.+-[A-Za-z0-9]{6}$':
    'Full ARN of a secret in AWS Secrets Manager',
  '^$|^sg-[0-9a-f]{8,17}$': 'A security group ID',
  '^[a-z][a-z0-9_-]{0,59}$':
    '1 to 60 lowercase letters, digits, `_` and `-`, starting with a letter',
  '^$|^arn:aws[a-z-]*:acm:[a-z0-9-]+:[0-9]{12}:certificate/[0-9a-f-]+$':
    'ARN of a certificate in AWS Certificate Manager',
  '^$|^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\\.)+[a-z]{2,63}$':
    'A DNS name, such as `logs.example.com`',
  '^$|^Z[A-Z0-9]{1,31}$': 'ID of a public Route 53 hosted zone',
  '^$|^arn:aws[a-z-]*:elasticloadbalancing:[a-z0-9-]+:[0-9]{12}:targetgroup/[A-Za-z0-9-]+/[0-9a-f]+$':
    'ARN of a target group',
}

// Parameters that the templates don't restrict, but whose value has one form
const UNRESTRICTED = {
  'Simple/CertificateArn': 'ARN of a certificate in AWS Certificate Manager',
}

const allowedText = (section, name, parameter) => {
  if (parameter.AllowedValues) {
    return parameter.AllowedValues.map((value) => `\`${value}\``).join(', ')
  }
  if (parameter.AllowedPattern) {
    return (
      PATTERNS[parameter.AllowedPattern] ??
      `(a pattern that this test doesn't know: ${parameter.AllowedPattern})`
    )
  }
  const { MinValue: min, MaxValue: max } = parameter
  if (min !== undefined && max !== undefined) return `${min} to ${max}`
  if (min !== undefined) return `${min} or more`
  if (max !== undefined) return `${max} or less`
  return UNRESTRICTED[`${section}/${name}`] ?? 'Text'
}

const defaultText = ({ Default: value }) => {
  if (value === undefined) return 'Required'
  return value === '' ? 'Empty' : `\`${value}\``
}

const readSection = (markdown, heading) => {
  const start = markdown.indexOf(`\n## ${heading}\n`)
  assert.notEqual(start, -1, `parameters.md has no section "${heading}"`)
  const section = markdown.slice(start + 1).split('\n## ')[0]
  const rows = section
    .split('\n')
    .filter((line) => line.startsWith('| `'))
    .map((line) => line.slice(1, -1).split(' | ').map((cell) => cell.trim()))
  return {
    count: Number(/(\d+) parameters\./.exec(section)?.[1]),
    parameters: rows.map(([name, allowed, value]) => ({
      name: name.replaceAll('`', ''),
      allowed,
      default: value,
    })),
  }
}

const readTemplate = async (file) => {
  const response = await fetch(`${TEMPLATES}/${file}`, {
    signal: AbortSignal.timeout(20_000),
  })
  assert.equal(response.status, 200, `${file} answered ${response.status}`)
  // CloudFormation's own tags, such as !Ref, are not used under Parameters
  return parse(await response.text(), { logLevel: 'error' }).Parameters
}

const markdown = await readFile(REFERENCE, 'utf8')

for (const [heading, file] of Object.entries(SECTIONS)) {
  test(`${heading}: the list is the one in ${file}`, async () => {
    const listed = readSection(markdown, heading)
    const template = Object.entries(await readTemplate(file))
    assert.deepEqual(
      listed.parameters,
      template.map(([name, parameter]) => ({
        name,
        allowed: allowedText(heading, name, parameter),
        default: defaultText(parameter),
      })),
    )
    assert.equal(listed.count, template.length, 'the number in the text')
  })
}
