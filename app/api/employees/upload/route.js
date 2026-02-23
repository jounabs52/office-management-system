import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';

export async function POST(request) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please log in' },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file');
    const folder = formData.get('folder'); // 'cv', 'experience-letters', or 'pictures'

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    if (!folder) {
      return NextResponse.json(
        { error: 'Folder type is required' },
        { status: 400 }
      );
    }

    // Validate file type based on folder
    const allowedTypes = {
      'cv': ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
      'experience-letters': ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
      'pictures': ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    };

    if (!allowedTypes[folder] || !allowedTypes[folder].includes(file.type)) {
      return NextResponse.json(
        { error: `Invalid file type for ${folder}. Allowed types: ${allowedTypes[folder]?.join(', ')}` },
        { status: 400 }
      );
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'File size must be less than 5MB' },
        { status: 400 }
      );
    }

    // Upload file and save metadata
    const fileId = await uploadAndSaveFile(
      file,
      folder,
      session.companyId,
      session.userId
    );

    return NextResponse.json({
      success: true,
      fileId,
      message: 'File uploaded successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('File upload error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to upload file' },
      { status: 500 }
    );
  }
}
