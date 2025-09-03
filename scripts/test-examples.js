#!/usr/bin/env node
/**
 * Test script to validate real-world usage examples with the tsconfig
 */

import { readFileSync } from "fs";
import { join } from "path";
import { parse as parseJsonc } from "jsonc-parser";

function validateTSConfigStructure() {
  console.log("🧪 Testing TSConfig structure and content...");

  try {
    const tsconfigPath = join(process.cwd(), "tsconfig.json");
    const tsconfigContent = readFileSync(tsconfigPath, "utf8");

    // Test that it's valid JSON/JSONC
    let config;
    try {
      config = parseJsonc(tsconfigContent);
      if (!config) {
        throw new Error("Failed to parse JSONC content");
      }
    } catch (error) {
      throw new Error(`TSConfig is not valid JSONC: ${error.message}`);
    }

    console.log("  ✓ TSConfig is valid JSONC");

    // Validate required fields for our specific use case
    const required = {
      compilerOptions: "object",
      "compilerOptions.target": "string",
      "compilerOptions.module": "string",
      "compilerOptions.moduleResolution": "string",
      "compilerOptions.strict": "boolean",
    };

    for (const [path, expectedType] of Object.entries(required)) {
      const keys = path.split(".");
      let current = config;

      for (const key of keys) {
        if (!(key in current)) {
          throw new Error(`Missing required field: ${path}`);
        }
        current = current[key];
      }

      if (expectedType === "boolean" && typeof current !== "boolean") {
        throw new Error(
          `Field ${path} should be boolean, got ${typeof current}`
        );
      } else if (expectedType === "string" && typeof current !== "string") {
        throw new Error(
          `Field ${path} should be string, got ${typeof current}`
        );
      } else if (expectedType === "object" && typeof current !== "object") {
        throw new Error(
          `Field ${path} should be object, got ${typeof current}`
        );
      }
    }

    console.log("  ✓ Required TSConfig fields are present and correctly typed");

    // Validate our specific modern Node.js ESM choices
    const expectedValues = {
      "compilerOptions.target": ["ES2022", "ES2023", "ESNext"],
      "compilerOptions.module": ["Node16", "NodeNext"],
      "compilerOptions.moduleResolution": ["Node16", "NodeNext"],
      "compilerOptions.strict": [true],
      "compilerOptions.esModuleInterop": [true],
      "compilerOptions.forceConsistentCasingInFileNames": [true],
      "compilerOptions.isolatedModules": [true],
      "compilerOptions.skipLibCheck": [true],
    };

    for (const [path, allowedValues] of Object.entries(expectedValues)) {
      const keys = path.split(".");
      let current = config;

      for (const key of keys) {
        current = current[key];
      }

      if (!allowedValues.includes(current)) {
        throw new Error(
          `Field ${path} has value '${current}', expected one of: ${allowedValues.join(
            ", "
          )}`
        );
      }
    }

    console.log(
      "  ✓ TSConfig values align with modern Node.js ESM best practices"
    );

    // Validate that strict mode options are properly configured
    if (config.compilerOptions.strict === true) {
      const strictOptions = [
        "noImplicitReturns",
        "noFallthroughCasesInSwitch",
        "noUncheckedIndexedAccess",
        "noImplicitOverride",
      ];

      for (const option of strictOptions) {
        if (
          config.compilerOptions[option] !== true &&
          config.compilerOptions[option] !== undefined
        ) {
          console.warn(
            `  ⚠️  Recommendation: Consider enabling ${option} for additional type safety`
          );
        }
      }

      // These should be enabled for our quality standards
      const qualityOptions = {
        noUnusedLocals: true,
        noImplicitReturns: true,
        noFallthroughCasesInSwitch: true,
        noUncheckedIndexedAccess: true,
      };

      for (const [option, expectedValue] of Object.entries(qualityOptions)) {
        if (config.compilerOptions[option] === expectedValue) {
          console.log(`  ✓ Quality option ${option} is properly configured`);
        }
      }
    }

    console.log("✅ TSConfig structure and content validation passed!");
  } catch (error) {
    console.error("❌ TSConfig validation failed:");
    console.error(error.message);
    process.exit(1);
  }
}

function validatePackageJson() {
  console.log("🧪 Testing package.json compatibility...");

  try {
    const packagePath = join(process.cwd(), "package.json");
    const packageContent = readFileSync(packagePath, "utf8");
    const packageJson = JSON.parse(packageContent);

    // Validate that our package.json makes sense for a tsconfig package
    if (packageJson.main !== "tsconfig.json") {
      console.warn(
        "  ⚠️  package.json main field should point to tsconfig.json for a tsconfig package"
      );
    } else {
      console.log(
        "  ✓ package.json main field correctly points to tsconfig.json"
      );
    }

    if (packageJson.type !== "module") {
      console.warn(
        '  ⚠️  package.json should have "type": "module" to align with ESM tsconfig'
      );
    } else {
      console.log('  ✓ package.json uses "type": "module" (ESM)');
    }

    // Check that engines.node is specified for Node.js specific config
    if (!packageJson.engines?.node) {
      console.warn(
        "  ⚠️  Consider specifying engines.node for Node.js specific tsconfig"
      );
    } else {
      console.log(
        `  ✓ Node.js engine requirement specified: ${packageJson.engines.node}`
      );
    }

    console.log("✅ Package.json compatibility validation passed!");
  } catch (error) {
    console.error("❌ Package.json validation failed:");
    console.error(error.message);
    process.exit(1);
  }
}

function testExtensibilityPatterns() {
  console.log("🧪 Testing common extensibility patterns...");

  try {
    // Test that the config can be extended (basic JSONC parsing)
    const tsconfigPath = join(process.cwd(), "tsconfig.json");
    const tsconfigContent = readFileSync(tsconfigPath, "utf8");

    const config = parseJsonc(tsconfigContent);

    // Test common extension patterns
    const commonExtensions = [
      {
        name: "Library Project",
        config: {
          extends: "./tsconfig.json",
          compilerOptions: {
            declaration: true,
            outDir: "./dist",
            rootDir: "./src",
          },
          include: ["src/**/*"],
          exclude: ["dist", "tests", "node_modules"],
        },
      },
      {
        name: "Application Project",
        config: {
          extends: "./tsconfig.json",
          compilerOptions: {
            outDir: "./build",
            sourceMap: false, // Override for production
          },
          include: ["src/**/*", "types/**/*"],
        },
      },
      {
        name: "Monorepo Package",
        config: {
          extends: "../../tsconfig.json",
          compilerOptions: {
            composite: true,
            rootDir: "./src",
            outDir: "./dist",
          },
          references: [{ path: "../shared" }, { path: "../utils" }],
        },
      },
    ];

    for (const example of commonExtensions) {
      try {
        // Merge configs to simulate extension
        const merged = {
          ...config,
          ...example.config,
          compilerOptions: {
            ...config.compilerOptions,
            ...example.config.compilerOptions,
          },
        };

        // Basic validation that merge makes sense
        if (
          !merged.compilerOptions ||
          typeof merged.compilerOptions !== "object"
        ) {
          throw new Error("Invalid merged compilerOptions");
        }

        console.log(`  ✓ ${example.name} extension pattern works`);
      } catch (error) {
        throw new Error(
          `${example.name} extension pattern failed: ${error.message}`
        );
      }
    }

    console.log("✅ Extensibility patterns validation passed!");
  } catch (error) {
    console.error("❌ Extensibility validation failed:");
    console.error(error.message);
    process.exit(1);
  }
}

// Run all validation tests
async function runAllTests() {
  console.log("🚀 Running TSConfig examples and validation tests...\n");

  validateTSConfigStructure();
  console.log("");

  validatePackageJson();
  console.log("");

  testExtensibilityPatterns();
  console.log("");

  console.log("🎉 All example tests passed successfully!");
}

runAllTests();
