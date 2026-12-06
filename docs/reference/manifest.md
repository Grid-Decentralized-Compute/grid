# Swarm manifest

The JSON description of a swarm job.

```json
{
  "v": 1,
  "image": "python:3.12-slim",
  "command": "python -c \"import sys; print(sum(int(n) for n in sys.stdin.read().split()))\"",
  "gpu": false,
  "tasks": ["1 2 3", "4 5 6", "7 8 9"]
}
```

## Fields

| Field | Description |
| --- | --- |
| `v` | Always `1` |
| `image` | Container image. Pin a digest (`image@sha256:…`) so every host runs the same bytes |
| `command` | Run with `sh -c` inside the container. Reads the task input on stdin, writes the result to stdout |
| `gpu` | `true` to require a GPU; hosts without one skip the job |
| `gpuModel` | Optional. Run only on this GPU model, named as the market shows it: `"RTX 5090"`, `"A100"`. Case, spaces and dashes do not matter. Implies `gpu` |
| `minVramGb` | Optional. Run only on GPUs with at least this much memory, in GB. Implies `gpu` |
| `tasks` | One string per task, passed on stdin as is. A task's number is its index |

## Choosing the hardware

`gpuModel` and `minVramGb` turn the hosts that fit into the pool for the job: every host with that card takes tasks from it, and the rest leave it alone. Name the model whenever the output comes from GPU arithmetic. Both replicas of a task then run on the same kind of card, which is what makes their outputs match byte for byte.

```json
{ "v": 1, "image": "…", "command": "…", "gpuModel": "RTX 5090", "minVramGb": 24, "tasks": ["…"] }
```

A host that claimed to be a card it is not would produce a different result, lose the comparison and have a fault recorded against its bond.

## Encoding

The manifest is the `manifest` argument of `postJob`, UTF-8 encoded, at most 64 KB. The contract stores its keccak256 hash and emits it in `JobPosted`; hosts read it from that event and check the hash. It is therefore public.

## Results

A run's result is the keccak256 hash of its exact stdout, up to 1 MB.

* A non-zero exit gives `error: exit <code>` followed by the output.
* A timeout gives `error: timed out`.

Honest hosts report failures the same way, so replicas still agree on them.
