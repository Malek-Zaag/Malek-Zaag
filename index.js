
require("isomorphic-unfetch");
const { promises: fs } = require("fs");
const path = require("path");

const FALLBACK_QUOTES = [
  { q: "Great things are done by a series of small things brought together.", a: "Vincent van Gogh" },
  { q: "It always seems impossible until it's done.", a: "Nelson Mandela" },
  { q: "Success is the sum of small efforts, repeated day in and day out.", a: "Robert Collier" },
  { q: "The secret of getting ahead is getting started.", a: "Mark Twain" },
];

async function fetchQuote(retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);

      try {
        const response = await fetch(
          "https://zenquotes.io/api/random",
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error(`ZenQuotes HTTP error: ${response.status}`);
        }

        const data = await response.json();

        if (!Array.isArray(data) || !data[0]?.q || !data[0]?.a) {
          throw new Error("Invalid ZenQuotes response");
        }

        return data[0];
      } finally {
        clearTimeout(timeout);
      }
    } catch (error) {
      console.warn(
        `Quote request failed (${attempt}/${retries}): ${error.message}`
      );

      if (attempt < retries) {
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
  }

  console.warn("Using fallback quote.");
  return FALLBACK_QUOTES[
    Math.floor(Math.random() * FALLBACK_QUOTES.length)
  ];
}

async function main() {
  try {
    const readmeTemplate = await fs.readFile(
      path.join(process.cwd(), "README.template.md"),
      "utf-8"
    );

    const officeQuote = await fetchQuote();

    console.log("Selected quote:", officeQuote);

    const readme = readmeTemplate
      .replace("{office_quote}", officeQuote.q)
      .replace("{office_character}", `- ${officeQuote.a}`);

    await fs.writeFile("README.md", readme, "utf-8");

    console.log("README.md successfully generated!");
  } catch (error) {
    console.error("Failed to generate README:", error);
    process.exitCode = 1;
  }
}

main();
