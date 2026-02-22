/**
 * Pool Address Validator & Test Utility
 *
 * Validates pool address generation, format compliance, and data integrity.
 * Provides testing utilities for the poolAddressService.
 */

import { poolAddressService, PoolAddress, MemberInfo } from './poolAddressService';

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export interface PoolGenerationTest {
  testName: string;
  poolType: 'streaming' | 'staking' | 'liquidity';
  result: PoolAddress | null;
  validation: ValidationResult;
  passedChecks: string[];
  failedChecks: string[];
}

class PoolAddressValidator {
  /**
   * Validate pool address format
   */
  validatePoolAddress(address: string): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check if address exists
    if (!address) {
      errors.push('Pool address is empty');
      return { isValid: false, errors, warnings };
    }

    // Check address length (44 characters total for Solana addresses)
    if (address.length !== 44) {
      errors.push(`Pool address length is ${address.length}, expected 44 characters`);
    }

    // Check base58 format (no 0, I, O, or l)
    const base58Chars = /^[123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz]*$/;
    if (!base58Chars.test(address)) {
      errors.push('Pool address contains invalid base58 characters');
    }

    // Check for valid prefix (ST, SP, LP, MB)
    const validPrefixes = ['ST', 'SP', 'LP', 'MB'];
    const prefix = address.substring(0, 2);
    if (!validPrefixes.includes(prefix)) {
      warnings.push(`Pool address prefix "${prefix}" is not standard (expected ST, SP, LP, or MB)`);
    }

    // Check address uniqueness (would need to pass existing pools)
    // This is just a format check here

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Validate pool object structure
   */
  validatePoolObject(pool: PoolAddress): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check required fields
    if (!pool.id) errors.push('Pool ID is missing');
    if (!pool.address) errors.push('Pool address is missing');
    if (!pool.memberAddress) errors.push('Member address is missing');
    if (!pool.type) errors.push('Pool type is missing');
    if (!pool.name) errors.push('Pool name is missing');
    if (!pool.createdAt) errors.push('Pool createdAt timestamp is missing');
    if (!pool.tokenProgram) errors.push('Pool tokenProgram is missing');
    if (!pool.status) errors.push('Pool status is missing');

    // Validate enum values
    const validTypes = ['liquidity', 'staking', 'streaming'];
    if (pool.type && !validTypes.includes(pool.type)) {
      errors.push(`Invalid pool type: ${pool.type}`);
    }

    const validStatuses = ['active', 'inactive', 'pending'];
    if (pool.status && !validStatuses.includes(pool.status)) {
      errors.push(`Invalid pool status: ${pool.status}`);
    }

    const validPrograms = ['spl-token', 'token-2022'];
    if (pool.tokenProgram && !validPrograms.includes(pool.tokenProgram)) {
      errors.push(`Invalid token program: ${pool.tokenProgram}`);
    }

    // Validate timestamps
    if (pool.createdAt) {
      try {
        const timestamp = new Date(pool.createdAt);
        if (isNaN(timestamp.getTime())) {
          errors.push('createdAt is not a valid ISO timestamp');
        }
      } catch (e) {
        errors.push('createdAt timestamp parsing failed');
      }
    }

    // Validate addresses
    const addressValidation = this.validatePoolAddress(pool.address);
    if (!addressValidation.isValid) {
      errors.push(`Pool address validation failed: ${addressValidation.errors.join(', ')}`);
    }

    const memberValidation = this.validatePoolAddress(pool.memberAddress);
    if (!memberValidation.isValid) {
      errors.push(`Member address validation failed: ${memberValidation.errors.join(', ')}`);
    }

    // Liquidity pool specific validation
    if (pool.type === 'liquidity') {
      if (!pool.tokenA) errors.push('Liquidity pool must have tokenA');
      if (!pool.tokenB) errors.push('Liquidity pool must have tokenB');
      if (pool.tokenA === pool.tokenB) {
        warnings.push('Liquidity pool has same token for both tokenA and tokenB');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Test streaming pool generation
   */
  testStreamingPoolGeneration(): PoolGenerationTest {
    try {
      const pool = poolAddressService.createStreamingPool(
        'Test Streaming Pool',
        'token-2022'
      );

      const validation = this.validatePoolObject(pool);
      const passedChecks: string[] = [];
      const failedChecks: string[] = [];

      // Detailed checks
      passedChecks.push(pool.type === 'streaming' ? '✓ Pool type is streaming' : '✗ Pool type mismatch');
      if (pool.type !== 'streaming') failedChecks.push('Pool type is not streaming');

      passedChecks.push(pool.status === 'active' ? '✓ Pool is active' : '✗ Pool status issue');
      if (pool.status !== 'active') failedChecks.push('Pool is not active');

      passedChecks.push(
        pool.address.startsWith('ST') ? '✓ Pool address has ST prefix' : '✗ Wrong prefix'
      );
      if (!pool.address.startsWith('ST')) failedChecks.push('Pool address missing ST prefix');

      passedChecks.push(
        pool.memberAddress.startsWith('MB') ? '✓ Member address has MB prefix' : '✗ Wrong prefix'
      );
      if (!pool.memberAddress.startsWith('MB')) failedChecks.push('Member address missing MB prefix');

      return {
        testName: 'Streaming Pool Generation',
        poolType: 'streaming',
        result: pool,
        validation,
        passedChecks,
        failedChecks,
      };
    } catch (error) {
      return {
        testName: 'Streaming Pool Generation',
        poolType: 'streaming',
        result: null,
        validation: {
          isValid: false,
          errors: [`Exception: ${error instanceof Error ? error.message : 'Unknown error'}`],
          warnings: [],
        },
        passedChecks: [],
        failedChecks: ['Pool generation failed'],
      };
    }
  }

  /**
   * Test staking pool generation
   */
  testStakingPoolGeneration(): PoolGenerationTest {
    try {
      const pool = poolAddressService.createStakingPool('Test Staking Pool', 'spl-token');

      const validation = this.validatePoolObject(pool);
      const passedChecks: string[] = [];
      const failedChecks: string[] = [];

      passedChecks.push(pool.type === 'staking' ? '✓ Pool type is staking' : '✗ Pool type mismatch');
      if (pool.type !== 'staking') failedChecks.push('Pool type is not staking');

      passedChecks.push(
        pool.address.startsWith('SP') ? '✓ Pool address has SP prefix' : '✗ Wrong prefix'
      );
      if (!pool.address.startsWith('SP')) failedChecks.push('Pool address missing SP prefix');

      passedChecks.push(
        pool.tokenProgram === 'spl-token' ? '✓ Using SPL Token program' : '✗ Wrong program'
      );

      return {
        testName: 'Staking Pool Generation',
        poolType: 'staking',
        result: pool,
        validation,
        passedChecks,
        failedChecks,
      };
    } catch (error) {
      return {
        testName: 'Staking Pool Generation',
        poolType: 'staking',
        result: null,
        validation: {
          isValid: false,
          errors: [`Exception: ${error instanceof Error ? error.message : 'Unknown error'}`],
          warnings: [],
        },
        passedChecks: [],
        failedChecks: ['Pool generation failed'],
      };
    }
  }

  /**
   * Test liquidity pool generation
   */
  testLiquidityPoolGeneration(): PoolGenerationTest {
    try {
      const pool = poolAddressService.createLiquidityPool(
        'Test Liquidity Pool',
        'TokenAMint111111111111111111111111111111111',
        'TokenBMint111111111111111111111111111111111',
        'token-2022'
      );

      const validation = this.validatePoolObject(pool);
      const passedChecks: string[] = [];
      const failedChecks: string[] = [];

      passedChecks.push(pool.type === 'liquidity' ? '✓ Pool type is liquidity' : '✗ Pool type mismatch');
      if (pool.type !== 'liquidity') failedChecks.push('Pool type is not liquidity');

      passedChecks.push(
        pool.address.startsWith('LP') ? '✓ Pool address has LP prefix' : '✗ Wrong prefix'
      );
      if (!pool.address.startsWith('LP')) failedChecks.push('Pool address missing LP prefix');

      passedChecks.push(pool.tokenA ? '✓ Token A is present' : '✗ Token A missing');
      passedChecks.push(pool.tokenB ? '✓ Token B is present' : '✗ Token B missing');

      return {
        testName: 'Liquidity Pool Generation',
        poolType: 'liquidity',
        result: pool,
        validation,
        passedChecks,
        failedChecks,
      };
    } catch (error) {
      return {
        testName: 'Liquidity Pool Generation',
        poolType: 'liquidity',
        result: null,
        validation: {
          isValid: false,
          errors: [`Exception: ${error instanceof Error ? error.message : 'Unknown error'}`],
          warnings: [],
        },
        passedChecks: [],
        failedChecks: ['Pool generation failed'],
      };
    }
  }

  /**
   * Run all pool generation tests
   */
  runAllTests(): {
    streamingTest: PoolGenerationTest;
    stakingTest: PoolGenerationTest;
    liquidityTest: PoolGenerationTest;
    summary: {
      totalTests: number;
      passedTests: number;
      failedTests: number;
      allValid: boolean;
    };
  } {
    const streamingTest = this.testStreamingPoolGeneration();
    const stakingTest = this.testStakingPoolGeneration();
    const liquidityTest = this.testLiquidityPoolGeneration();

    const allTests = [streamingTest, stakingTest, liquidityTest];
    const passedTests = allTests.filter(t => t.validation.isValid).length;
    const totalTests = allTests.length;

    return {
      streamingTest,
      stakingTest,
      liquidityTest,
      summary: {
        totalTests,
        passedTests,
        failedTests: totalTests - passedTests,
        allValid: passedTests === totalTests,
      },
    };
  }

  /**
   * Test member address generation
   */
  testMemberAddressGeneration(): {
    isValid: boolean;
    addresses: string[];
    validation: ValidationResult[];
  } {
    const pool = poolAddressService.createStreamingPool('Member Test Pool', 'token-2022');
    const addresses = [pool.memberAddress];
    const validation = [this.validatePoolAddress(pool.memberAddress)];

    // Add a few more members
    for (let i = 0; i < 3; i++) {
      const member = poolAddressService.addMemberToPool(pool.id, 'participant');
      addresses.push(member.address);
      validation.push(this.validatePoolAddress(member.address));
    }

    const allValid = validation.every(v => v.isValid);

    return {
      isValid: allValid,
      addresses,
      validation,
    };
  }

  /**
   * Test address uniqueness
   */
  testAddressUniqueness(): {
    generatedPools: number;
    uniqueAddresses: number;
    duplicates: number;
    isUnique: boolean;
  } {
    const testPools: PoolAddress[] = [];

    // Generate multiple pools
    for (let i = 0; i < 10; i++) {
      testPools.push(poolAddressService.createStreamingPool(`Pool ${i}`, 'token-2022'));
    }

    const addresses = testPools.map(p => p.address);
    const uniqueAddresses = new Set(addresses).size;
    const duplicates = addresses.length - uniqueAddresses;

    return {
      generatedPools: testPools.length,
      uniqueAddresses,
      duplicates,
      isUnique: duplicates === 0,
    };
  }

  /**
   * Generate test report
   */
  generateTestReport(): string {
    const tests = this.runAllTests();
    const memberTest = this.testMemberAddressGeneration();
    const uniquenessTest = this.testAddressUniqueness();

    let report = '\n📊 POOL ADDRESS SERVICE TEST REPORT\n';
    report += '=====================================\n\n';

    // Pool generation tests
    report += '1️⃣  POOL GENERATION TESTS\n';
    report += '─────────────────────────\n';

    [tests.streamingTest, tests.stakingTest, tests.liquidityTest].forEach(test => {
      report += `\n${test.testName}: ${test.validation.isValid ? '✅ PASS' : '❌ FAIL'}\n`;
      if (test.result) {
        report += `  Address: ${test.result.address}\n`;
        report += `  Member:  ${test.result.memberAddress}\n`;
      }
      if (test.validation.errors.length > 0) {
        report += `  Errors:\n`;
        test.validation.errors.forEach(e => (report += `    - ${e}\n`));
      }
      if (test.validation.warnings.length > 0) {
        report += `  Warnings:\n`;
        test.validation.warnings.forEach(w => (report += `    - ${w}\n`));
      }
    });

    // Summary
    report += `\n\nTest Summary:\n`;
    report += `  Total Tests: ${tests.summary.totalTests}\n`;
    report += `  Passed: ${tests.summary.passedTests}\n`;
    report += `  Failed: ${tests.summary.failedTests}\n`;
    report += `  Status: ${tests.summary.allValid ? '✅ ALL TESTS PASSED' : '❌ SOME TESTS FAILED'}\n`;

    // Member tests
    report += `\n2️⃣  MEMBER ADDRESS TESTS\n`;
    report += `─────────────────────────\n`;
    report += `  Status: ${memberTest.isValid ? '✅ PASS' : '❌ FAIL'}\n`;
    report += `  Addresses Generated: ${memberTest.addresses.length}\n`;
    report += `  All Valid: ${memberTest.validation.every(v => v.isValid) ? '✅ YES' : '❌ NO'}\n`;

    // Uniqueness tests
    report += `\n3️⃣  ADDRESS UNIQUENESS TESTS\n`;
    report += `─────────────────────────────\n`;
    report += `  Pools Generated: ${uniquenessTest.generatedPools}\n`;
    report += `  Unique Addresses: ${uniquenessTest.uniqueAddresses}\n`;
    report += `  Duplicates: ${uniquenessTest.duplicates}\n`;
    report += `  Status: ${uniquenessTest.isUnique ? '✅ ALL UNIQUE' : '❌ DUPLICATES FOUND'}\n`;

    report += '\n=====================================\n';

    return report;
  }
}

export const poolAddressValidator = new PoolAddressValidator();
