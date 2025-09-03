#!/usr/bin/env node
/**
 * Test script to validate that the tsconfig.json is valid and compiles successfully
 */

import { spawn } from "child_process";
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "fs";
import { join } from "path";

const testDir = join(process.cwd(), "test-temp");

async function runCommand(command, args, cwd = process.cwd()) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      stdio: "pipe",
      shell: true,
    });

    let stdout = "";
    let stderr = "";

    child.stdout?.on("data", (data) => (stdout += data.toString()));
    child.stderr?.on("data", (data) => (stderr += data.toString()));

    // Add timeout
    const timeout = setTimeout(() => {
      child.kill();
      reject(new Error("Command timed out after 30 seconds"));
    }, 30000);

    child.on("close", (code) => {
      clearTimeout(timeout);
      if (code === 0) {
        resolve({ stdout, stderr });
      } else {
        reject(
          new Error(`Command failed with code ${code}:\n${stderr}\n${stdout}`)
        );
      }
    });

    child.on("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });
  });
}

async function testTSConfigCompilation() {
  console.log("🧪 Testing TSConfig compilation...");

  try {
    // Clean up any existing test directory
    try {
      rmSync(testDir, { recursive: true, force: true });
    } catch {}

    // Create test directory
    mkdirSync(testDir, { recursive: true });

    // Create a test tsconfig that extends our base
    const testTSConfig = {
      extends: "../tsconfig.json",
      compilerOptions: {
        outDir: "./dist",
        rootDir: "./src",
      },
      include: ["src/**/*"],
      exclude: ["dist", "node_modules"],
    };

    writeFileSync(
      join(testDir, "tsconfig.json"),
      JSON.stringify(testTSConfig, null, 2)
    );

    // Create test source directory and files
    mkdirSync(join(testDir, "src"), { recursive: true });

    // Test basic TypeScript features that our config should support
    const testFiles = {
      "index.ts": `
// Test modern ESM exports
export const greeting = "Hello, TypeScript!" as const;
export default greeting;

// Test strict type checking
function add(a: number, b: number): number {
  return a + b;
}

// Test JSON module import (if we have a test JSON file)
// import packageInfo from "../package.json" with { type: "json" };

// Test that noUncheckedIndexedAccess works
const arr: string[] = ["test"];
const maybeValue: string | undefined = arr[0]; // Should be string | undefined

// Test that noImplicitReturns works
function processValue(x: number): string {
  if (x > 0) {
    return "positive";
  } else if (x < 0) {
    return "negative";
  } else {
    return "zero";
  }
}

export { add, maybeValue, processValue };
`,
      "utils.ts": `
// Test ESM imports/exports
import { greeting } from './index.js'; // Note .js extension for Node16 module resolution

// Test that isolatedModules works
export const utils = {
  formatGreeting: (name: string): string => \`\${greeting}, \${name}!\`,
  
  // Test strict null checks
  safeParse: (json: string): unknown | null => {
    try {
      return JSON.parse(json);
    } catch {
      return null;
    }
  }
};

// Test class with strict property initialization
export class TestClass {
  private readonly value: string; // Should require initialization
  
  constructor(value: string) {
    this.value = value;
  }
  
  getValue(): string {
    return this.value;
  }
}
`,
      "package.json": `{
  "type": "module",
  "name": "test-compilation",
  "version": "1.0.0"
}`,
    };

    // Write test files
    for (const [filename, content] of Object.entries(testFiles)) {
      writeFileSync(join(testDir, "src", filename), content);
    }

    // Test TypeScript compilation
    console.log("  ✓ Created test project structure");

    // Check if TypeScript compiler can parse the configuration
    await runCommand("npx", ["tsc", "--noEmit", "--project", "."], testDir);
    console.log("  ✓ TypeScript compilation check passed");

    // Validate that our strict settings are working by testing a file that should fail
    const badTypeScriptCode = `
// This should fail due to strict type checking
function badFunction(x) { // implicit any
  return x.foo.bar; // unsafe property access
}
`;

    writeFileSync(join(testDir, "src", "should-fail.ts"), badTypeScriptCode);

    try {
      await runCommand("npx", ["tsc", "--noEmit", "--project", "."], testDir);
      throw new Error(
        "Expected TypeScript compilation to fail with strict settings"
      );
    } catch (error) {
      if (error.message.includes("Expected TypeScript compilation to fail")) {
        throw error;
      }
      // Expected to fail - this is good
      console.log(
        "  ✓ Strict type checking is working (bad code correctly rejected)"
      );
    }

    console.log("✅ TSConfig compilation tests passed!");
  } catch (error) {
    console.error("❌ TSConfig compilation test failed:");
    console.error(error.message);
    process.exit(1);
  } finally {
    // Clean up
    try {
      rmSync(testDir, { recursive: true, force: true });
    } catch {}
  }
}

// Run the test
testTSConfigCompilation();
