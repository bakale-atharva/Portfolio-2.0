import type { CaseStudyDraft } from "./types";

export const pipoai: CaseStudyDraft = {
  slug: "pipoai",
  problem:
    "Running an AI model on your own machine keeps your data private, but capable models are far bigger than an ordinary laptop's memory. The usual answers are to buy a large graphics card, or to send everything to someone else's servers.\n\nI wanted to know how far an ordinary laptop could go. Mine has 8 GB of memory and a 4 GB graphics card. The model I wanted to run has 35 billion parameters, in a file of 12 GB even after heavy compression.",
  audience:
    "People and teams who want AI that works on private documents without sending them away.",
  role: "Research, engineering and testing. I set up the model server, wrote the change to its engine, and built the tools that measure it.",
  constraints: [
    "An Intel i5 laptop with 8 GB of memory, a 4 GB RTX 3050 and one SSD.",
    "The model has to give the same answers after every speed change.",
    "It has to run all day beside normal work, and recover by itself.",
    "A gain only counts if it's bigger than the difference between repeat runs.",
  ],
  diagram: {
    caption: "Where the model lives while it writes an answer.",
    nodes: [
      {
        id: "agent",
        label: "AI agent",
        detail: "Asks through one local address",
      },
      {
        id: "server",
        label: "Model server",
        detail: "Loads the fast, code or hard model as needed",
      },
      {
        id: "gpu",
        label: "Graphics card, 4 GB",
        detail: "The parts used for every word",
      },
      {
        id: "ram",
        label: "Memory, 8 GB",
        detail: "Holds the experts used most recently",
      },
      {
        id: "ssd",
        label: "SSD",
        detail: "The full model file, read on demand",
      },
    ],
    links: [
      { from: "agent", to: "server", label: "Question" },
      { from: "server", to: "gpu", label: "Runs the shared layers" },
      { from: "server", to: "ram", label: "Picks a few experts per word" },
      { from: "ram", to: "ssd", label: "Fetches the missing ones" },
    ],
  },
  decisions: [
    {
      title: "Stream the model from the SSD",
      choice:
        "This kind of model is split into many \"experts\" and uses only a few for each word. The shared parts stay on the graphics card, and the experts are read from the SSD when they're needed.",
      tradeoff:
        "Speed depends on the SSD. The large model writes about 3 to 4 tokens a second, a little under that in words, so it suits careful background work. A small model that fits on the graphics card handles quick replies.",
    },
    {
      title: "Change the engine, not just its settings",
      choice:
        "Measurements showed the SSD fully busy with thousands of tiny reads. I added a small patch to llama.cpp that asks for each chosen expert in one larger read. Writing speed rose 46%, from 1.67 to 2.44 tokens a second, and the output was identical in all nine runs.",
      tradeoff:
        "The patch works only on Windows, and I have to rebuild and test it for each new version of llama.cpp.",
    },
    {
      title: "Use a smaller version of the model",
      choice:
        "A more compressed version roughly doubled the speed again, from 1.88 to 3.62 tokens a second. It passed the same checks as the larger file: 6 of 6 reasoning questions and 4 of 4 tool calls.",
      tradeoff:
        "Ten checks is a small test. More compression can cause mistakes that a set this size won't catch.",
    },
  ],
  outcome:
    "A 35-billion-parameter model running on a laptop with 8 GB of memory, alongside a fast 4-billion one. Both serve my own agents every day through one local address. Every experiment is written up in the repository, including the ones that didn't help.",
  nextSteps:
    "The reads are still smaller than the SSD likes, so the patch has room to improve, for example by guessing the next layer's experts. I'd also test quality on far more questions before using the compressed model for a client.",
  screenshots: [],
  sources: [
    {
      claim: "Hardware: i5-11320H, 8 GB memory, 4 GB RTX 3050",
      file: "Pipopiler/README.md (Target hardware)",
    },
    {
      claim: "The large model is Qwen3.6-35B-A3B, 12.3 GB",
      file: "experiments/06-smaller-quants/README.md",
    },
    {
      claim: "Shared parts on the graphics card, experts read from the SSD",
      file: "Pipopiler/README.md (How it works)",
    },
    {
      claim: "Large model writes 2.9 to 4.1 tokens a second",
      file: "Pipopiler/README.md (Model tiers), measured at 48k context",
    },
    {
      claim: "46% faster, 1.67 to 2.44, identical output in 9 runs",
      file: "experiments/05-expert-preread/README.md (Results)",
    },
    {
      claim: "Smaller file: 1.88 to 3.62 tokens a second, 6/6 and 4/4",
      file: "experiments/06-smaller-quants/README.md (Results)",
    },
    {
      claim: "The patch is Windows only and must be rebuilt per version",
      file: "experiments/05-expert-preread/preread.patch, README.md",
    },
    {
      claim: "Experiments that didn't help are written up too",
      file: "experiments/01-prefetcher/README.md, 07-littlebit/README.md",
    },
    {
      claim: "Your project summary says \"local-only\", but the README now sends the agent's default model to NVIDIA's servers. This draft avoids the claim. Please correct the summary",
      file: "README.md (first paragraph)",
    },
    {
      claim: "Please confirm: you use it every day, and it's meant for private documents",
      file: "README.md (Everyday commands) suggests the first; the second is from your Private AI service",
    },
  ],
};
