import { NextResponse } from 'next/server';
import { findUserByEmail } from '@/lib/db';
import { createSession } from '@/lib/auth';
import bcrypt from 'bcryptjs';

export async function POST(request) {
  try {
    const { email, password } = await request.json();

    // Validation
    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    // Find user by email
    const user = await findUserByEmail(email);

    if (!user) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Compare passwords
    // Note: If passwords are stored as plain text (like '1122'), we'll handle both cases
    let isPasswordValid = false;

    if (user.password.startsWith('$2a$') || user.password.startsWith('$2b$')) {
      // Password is hashed with bcrypt
      isPasswordValid = await bcrypt.compare(password, user.password);
    } else {
      // Password is stored as plain text (temporary fallback for development)
      isPasswordValid = password === user.password;

      // TODO: In production, all passwords should be hashed
      console.warn('Warning: User has plain text password. Please hash passwords in production.');
    }

    if (!isPasswordValid) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Create session
    await createSession(user);

    // Minimal response for faster processing
    return NextResponse.json(
      { success: true },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store', // Prevent caching of auth responses
        }
      }
    );
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
