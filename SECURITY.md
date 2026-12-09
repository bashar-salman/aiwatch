# Security Policy

## Supported versions

Security fixes are provided for the latest released minor version. Older
versions may receive fixes at the maintainer's discretion.

## Reporting a vulnerability

Please **do not open a public issue** for a security problem.

Email **bashar.a.salman@outlook.com** with:

- a description of the issue;
- steps to reproduce or a proof of concept;
- the affected version, platform and browser/WebView;
- any suggested mitigation.

You will receive an acknowledgement as soon as possible. Please allow time for
a fix and a coordinated disclosure before publishing details.

## Scope

In scope:

- the web application and its build output;
- the Debian package and Android application;
- the data pipeline and published data files;
- authentication-free local storage handling;
- dependency and supply-chain issues.

Out of scope:

- vulnerabilities in third-party models, tools or websites that AIWatch links
  to;
- social engineering;
- denial-of-service against public APIs used as data sources;
- issues that require an already compromised device or browser.

## Safe harbour

We will not pursue legal action against researchers who act in good faith,
avoid privacy violations and data destruction, and give us reasonable time to
respond before disclosure.

## Data and model safety

AIWatch displays metadata about third-party models and tools. It does not host
model weights. Before downloading a model, verify:

- the licence and usage restrictions;
- the file format (`safetensors` is generally safer than `pickle`);
- the publisher and repository provenance;
- any known security advisories.

Security tools listed in the app are for authorised testing only. Never use
them against systems you do not own or have written permission to test.
