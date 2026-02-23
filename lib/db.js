// Supabase Database Connection
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase environment variables. Please check your .env.local file.');
}

// Create Supabase client with service role key for server-side operations
const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

/**
 * Find user by email from Supabase database
 * @param {string} email - User email
 * @returns {Promise<object|null>} User object or null if not found
 */
export async function findUserByEmail(email) {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // No rows returned
        return null;
      }
      console.error('Database error finding user by email:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Error in findUserByEmail:', error);
    return null;
  }
}

/**
 * Find user by ID from Supabase database
 * @param {number} id - User ID
 * @returns {Promise<object|null>} User object or null if not found
 */
export async function findUserById(id) {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // No rows returned
        return null;
      }
      console.error('Database error finding user by ID:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Error in findUserById:', error);
    return null;
  }
}

export default supabase;
