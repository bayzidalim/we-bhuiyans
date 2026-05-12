/**
 * Bug Condition Exploration Test
 * 
 * This script explores the database infrastructure to verify the bug exists.
 * Tests concrete failing cases: missing RPC function, empty tables, RLS policy blocks.
 * 
 * EXPECTED OUTCOME: Test FAILS - failure confirms the bug exists
 * 
 * Run with: npx tsx frontend/scripts/bug-condition-exploration.ts
 */

import { createClient } from '@supabase/supabase-js';

// Supabase configuration
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
  process.exit(1);
}

// Admin client that bypasses RLS
const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

interface TestResult {
  name: string;
  passed: boolean;
  details: string;
  error?: string;
}

const results: TestResult[] = [];

async function testRPCFunctionExists(): Promise<TestResult> {
  console.log('\n🔍 Testing Requirement 1.2: RPC function get_activity_feed()...\n');
  
  try {
    const { data, error } = await supabaseAdmin.rpc('get_activity_feed', {
      lim: 5,
      off: 0
    });

    if (error) {
      // RPC function doesn't exist - this is the BUG
      return {
        name: '1.2 RPC function get_activity_feed() exists',
        passed: false,
        details: `RPC function does not exist or returned error: ${error.message}`,
        error: error.message
      };
    }

    // RPC function works
    return {
      name: '1.2 RPC function get_activity_feed() exists',
      passed: true,
      details: `RPC function exists and returned ${Array.isArray(data) ? data.length : 'N/A'} activities`
    };
  } catch (err: any) {
    return {
      name: '1.2 RPC function get_activity_feed() exists',
      passed: false,
      details: `Exception: ${err.message}`,
      error: err.message
    };
  }
}

async function testPhotosTableNotEmpty(): Promise<TestResult> {
  console.log('\n🔍 Testing Requirement 1.3 & 1.4: photos table has data...\n');
  
  try {
    const { data, error, count } = await supabaseAdmin
      .from('photos')
      .select('*', { count: 'exact', head: true });

    if (error) {
      return {
        name: '1.4 photos table is not empty',
        passed: false,
        details: `Query error: ${error.message}`,
        error: error.message
      };
    }

    const rowCount = count ?? 0;
    
    if (rowCount === 0) {
      // Table is empty - this is the BUG
      return {
        name: '1.4 photos table is not empty',
        passed: false,
        details: `photos table is empty (0 rows) - no seed data exists`,
        error: 'Table is empty'
      };
    }

    return {
      name: '1.4 photos table is not empty',
      passed: true,
      details: `photos table contains ${rowCount} rows`
    };
  } catch (err: any) {
    return {
      name: '1.4 photos table is not empty',
      passed: false,
      details: `Exception: ${err.message}`,
      error: err.message
    };
  }
}

async function testAlbumsTableNotEmpty(): Promise<TestResult> {
  console.log('\n🔍 Testing Requirement 1.3 & 1.4: photo_albums table has data...\n');
  
  try {
    const { data, error, count } = await supabaseAdmin
      .from('photo_albums')
      .select('*', { count: 'exact', head: true });

    if (error) {
      return {
        name: '1.3 photo_albums table is not empty',
        passed: false,
        details: `Query error: ${error.message}`,
        error: error.message
      };
    }

    const rowCount = count ?? 0;
    
    if (rowCount === 0) {
      // Table is empty - this is the BUG
      return {
        name: '1.3 photo_albums table is not empty',
        passed: false,
        details: `photo_albums table is empty (0 rows) - no seed data exists`,
        error: 'Table is empty'
      };
    }

    return {
      name: '1.3 photo_albums table is not empty',
      passed: true,
      details: `photo_albums table contains ${rowCount} rows`
    };
  } catch (err: any) {
    return {
      name: '1.3 photo_albums table is not empty',
      passed: false,
      details: `Exception: ${err.message}`,
      error: err.message
    };
  }
}

async function testStoriesTableNotEmpty(): Promise<TestResult> {
  console.log('\n🔍 Testing Requirement 1.6: stories table has data...\n');
  
  try {
    const { data, error, count } = await supabaseAdmin
      .from('stories')
      .select('*', { count: 'exact', head: true })
      .eq('published', true);

    if (error) {
      return {
        name: '1.6 stories table has published stories',
        passed: false,
        details: `Query error: ${error.message}`,
        error: error.message
      };
    }

    const rowCount = count ?? 0;
    
    if (rowCount === 0) {
      // Table is empty - this is the BUG
      return {
        name: '1.6 stories table has published stories',
        passed: false,
        details: `stories table has no published stories (0 rows)`,
        error: 'No published stories'
      };
    }

    return {
      name: '1.6 stories table has published stories',
      passed: true,
      details: `stories table contains ${rowCount} published stories`
    };
  } catch (err: any) {
    return {
      name: '1.6 stories table has published stories',
      passed: false,
      details: `Exception: ${err.message}`,
      error: err.message
    };
  }
}

async function testRLSPoliciesAllowSelect(): Promise<TestResult> {
  console.log('\n🔍 Testing Requirement 1.5: RLS policies allow SELECT...\n');
  
  try {
    // Test that service role can SELECT (should bypass RLS)
    const { error: photosError } = await supabaseAdmin
      .from('photos')
      .select('id')
      .limit(1);

    const { error: albumsError } = await supabaseAdmin
      .from('photo_albums')
      .select('id')
      .limit(1);

    const photosBlocked = !!photosError;
    const albumsBlocked = !!albumsError;

    if (photosBlocked || albumsBlocked) {
      // RLS is blocking queries - this could be the BUG
      return {
        name: '1.5 RLS policies allow SELECT with service role',
        passed: false,
        details: `RLS blocking detected: photos=${photosBlocked ? photosError.message : 'OK'}, albums=${albumsBlocked ? albumsError.message : 'OK'}`,
        error: photosError?.message || albumsError?.message || 'RLS blocked'
      };
    }

    return {
      name: '1.5 RLS policies allow SELECT with service role',
      passed: true,
      details: 'Service role can SELECT from photos and photo_albums'
    };
  } catch (err: any) {
    return {
      name: '1.5 RLS policies allow SELECT with service role',
      passed: false,
      details: `Exception: ${err.message}`,
      error: err.message
    };
  }
}

async function testPhotosHaveRecentData(): Promise<TestResult> {
  console.log('\n🔍 Testing Requirement 2.1: Recent data for activity feed (last 90 days)...\n');
  
  try {
    // Check if photos have created_at within last 90 days
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

    const { data, error, count } = await supabaseAdmin
      .from('photos')
      .select('created_at', { count: 'exact', head: true })
      .gte('created_at', ninetyDaysAgo.toISOString());

    if (error) {
      return {
        name: '2.1 Photos have recent data (last 90 days)',
        passed: false,
        details: `Query error: ${error.message}`,
        error: error.message
      };
    }

    const recentCount = count ?? 0;
    
    if (recentCount === 0) {
      return {
        name: '2.1 Photos have recent data (last 90 days)',
        passed: false,
        details: `No photos with created_at in last 90 days (needed for activity feed)`,
        error: 'No recent photos'
      };
    }

    return {
      name: '2.1 Photos have recent data (last 90 days)',
      passed: true,
      details: `Found ${recentCount} photos from last 90 days`
    };
  } catch (err: any) {
    return {
      name: '2.1 Photos have recent data (last 90 days)',
      passed: false,
      details: `Exception: ${err.message}`,
      error: err.message
    };
  }
}

async function runTests() {
  console.log('='.repeat(60));
  console.log('🔬 BUG CONDITION EXPLORATION TEST');
  console.log('Testing database infrastructure for missing data display bug');
  console.log('='.repeat(60));
  
  // Run all tests
  results.push(await testRPCFunctionExists());
  results.push(await testPhotosTableNotEmpty());
  results.push(await testAlbumsTableNotEmpty());
  results.push(await testStoriesTableNotEmpty());
  results.push(await testRLSPoliciesAllowSelect());
  results.push(await testPhotosHaveRecentData());

  // Print results
  console.log('\n' + '='.repeat(60));
  console.log('📊 TEST RESULTS');
  console.log('='.repeat(60));

  let passCount = 0;
  let failCount = 0;

  for (const result of results) {
    const status = result.passed ? '✅ PASS' : '❌ FAIL';
    console.log(`\n${status} - ${result.name}`);
    console.log(`   Details: ${result.details}`);
    if (result.error) {
      console.log(`   Error: ${result.error}`);
    }
    
    if (result.passed) passCount++;
    else failCount++;
  }

  console.log('\n' + '='.repeat(60));
  console.log(`📈 Summary: ${passCount} passed, ${failCount} failed`);
  console.log('='.repeat(60));

  // Document counterexamples
  console.log('\n🔍 COUNTEREXAMPLES FOUND (Bug Evidence):');
  console.log('-'.repeat(40));
  
  const failures = results.filter(r => !r.passed);
  if (failures.length === 0) {
    console.log('✅ No bugs detected - database infrastructure is complete!');
  } else {
    for (const failure of failures) {
      console.log(`\n❌ ${failure.name}`);
      console.log(`   ${failure.details}`);
    }
  }

  // Exit with appropriate code
  // For exploration test, FAILURE is EXPECTED and CORRECT
  // This confirms the bug exists
  if (failCount > 0) {
    console.log('\n⚠️  Test FAILED as expected - bug confirmed!');
    console.log('This failure proves the database infrastructure is incomplete.');
    process.exit(1);
  } else {
    console.log('\n✅ All tests passed - database infrastructure appears complete!');
    process.exit(0);
  }
}

runTests().catch(console.error);
