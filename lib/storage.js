import { NextResponse } from "next/server";
import supabase from "@/lib/db";
import { getSession } from "@/lib/auth";

const BUCKET_NAME = "office-info";

async function ensureBucketExists() {
  try {
    const { data: buckets } = await supabase.storage.listBuckets();
    const bucketExists = buckets?.some((bucket) => bucket.name === BUCKET_NAME);

    if (!bucketExists) {
      await supabase.storage.createBucket(BUCKET_NAME, {
        public: true,
        fileSizeLimit: 2 * 1024 * 1024,
        allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
      });
    }
  } catch (error) {
    console.error("Error ensuring bucket exists:", error);
  }
}

export async function GET(request) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: "Unauthorized - Please log in" },
        { status: 401 }
      );
    }

    const { data, error } = await supabase
      .from("companies")
      .select(
        "id, name, email, phone, address, city, country, timezone, currency, fiscal_year_start, date_format, time_format, logo_file_id, status"
      )
      .eq("id", session.companyId)
      .single();

    if (error) {
      console.error("Database error:", error);
      return NextResponse.json({ error: "Company not found" }, { status: 404 });
    }

    // Get logo URL from file_storage table if logo_file_id exists
    let logoUrl = null;
    if (data.logo_file_id) {
      const { data: fileRecord } = await supabase
        .from("file_storage")
        .select("file_url")
        .eq("id", data.logo_file_id)
        .single();

      logoUrl = fileRecord?.file_url || null;
    }

    return NextResponse.json({
      company: {
        ...data,
        logo_url: logoUrl,
      },
    });
  } catch (error) {
    console.error("Error fetching company:", error);
    return NextResponse.json(
      { error: "Failed to fetch company details" },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: "Unauthorized - Please log in" },
        { status: 401 }
      );
    }

    const contentType = request.headers.get("content-type") || "";

    let updateData = {};
    let logoFile = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();

      updateData = {
        name: formData.get("name"),
        email: formData.get("email"),
        phone: formData.get("phone"),
        address: formData.get("address"),
        city: formData.get("city"),
        country: formData.get("country"),
        timezone: formData.get("timezone"),
        currency: formData.get("currency"),
        fiscal_year_start: formData.get("fiscal_year_start"),
        date_format: formData.get("date_format"),
        time_format: formData.get("time_format"),
      };

      logoFile = formData.get("logo");
    } else {
      updateData = await request.json();
    }

    const {
      name,
      email,
      phone,
      address,
      city,
      country,
      timezone,
      currency,
      fiscal_year_start,
      date_format,
      time_format,
    } = updateData;

    // Validation
    if (!name || !name.trim()) {
      return NextResponse.json(
        { error: "Company name is required" },
        { status: 400 }
      );
    }

    if (!email || !email.trim()) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Invalid email format" },
        { status: 400 }
      );
    }

    // Prepare update object
    const companyUpdate = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone?.trim() || null,
      address: address?.trim() || null,
      city: city?.trim() || null,
      country: country?.trim() || null,
      timezone: timezone || "Asia/Karachi",
      currency: currency || "PKR",
      fiscal_year_start: fiscal_year_start || null,
      date_format: date_format || "DD/MM/YYYY",
      time_format: time_format || "24h",
      updated_at: new Date().toISOString(),
    };

    // Handle logo upload if provided
    if (logoFile && logoFile.size > 0) {
      if (logoFile.size > 2 * 1024 * 1024) {
        return NextResponse.json(
          { error: "Logo file size must be less than 2MB" },
          { status: 400 }
        );
      }

      const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
      if (!allowedTypes.includes(logoFile.type)) {
        return NextResponse.json(
          { error: "Logo must be a JPG, PNG, or WebP image" },
          { status: 400 }
        );
      }

      // Ensure bucket exists
      await ensureBucketExists();

      // Get current company to check for existing logo
      const { data: currentCompany } = await supabase
        .from("companies")
        .select("logo_file_id")
        .eq("id", session.companyId)
        .single();

      // Delete old logo if exists
      if (currentCompany?.logo_file_id) {
        const { data: oldFile } = await supabase
          .from("file_storage")
          .select("file_url")
          .eq("id", currentCompany.logo_file_id)
          .single();

        // Extract file path from URL and delete from storage
        if (oldFile?.file_url) {
          const urlParts = oldFile.file_url.split("/office-info/");
          if (urlParts[1]) {
            await supabase.storage.from(BUCKET_NAME).remove([urlParts[1]]);
          }
        }

        await supabase
          .from("file_storage")
          .delete()
          .eq("id", currentCompany.logo_file_id);
      }

      // Generate unique filename
      const timestamp = Date.now();
      const randomString = Math.random().toString(36).substring(7);
      const fileExt = logoFile.name.split(".").pop().toLowerCase();
      const fileName = `${timestamp}-${randomString}.${fileExt}`;
      const filePath = `${session.companyId}/logos/${fileName}`;

      // Convert file to buffer
      const arrayBuffer = await logoFile.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      // Upload to storage
      const { error: uploadError } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(filePath, buffer, {
          contentType: logoFile.type,
          cacheControl: "3600",
          upsert: true,
        });

      if (uploadError) {
        console.error("Logo upload error:", uploadError);
        return NextResponse.json(
          { error: "Failed to upload logo" },
          { status: 500 }
        );
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from(BUCKET_NAME)
        .getPublicUrl(filePath);

      // Save file metadata to file_storage table (matching your schema)
      const { data: fileRecord, error: fileError } = await supabase
        .from("file_storage")
        .insert({
          company_id: session.companyId,
          uploaded_by: session.userId,
          file_name: logoFile.name,
          file_url: urlData.publicUrl,
          file_type: logoFile.type,
          file_size: logoFile.size,
          related_table: "companies",
          related_id: session.companyId,
          created_at: new Date().toISOString(),
        })
        .select("id")
        .single();

      if (fileError) {
        console.error("File record error:", fileError);
        // Cleanup uploaded file
        await supabase.storage.from(BUCKET_NAME).remove([filePath]);
        return NextResponse.json(
          { error: "Failed to save file record" },
          { status: 500 }
        );
      }

      companyUpdate.logo_file_id = fileRecord.id;
    }

    // Update company in database
    const { data, error } = await supabase
      .from("companies")
      .update(companyUpdate)
      .eq("id", session.companyId)
      .select()
      .single();

    if (error) {
      console.error("Database error:", error);
      return NextResponse.json(
        { error: "Failed to update company settings" },
        { status: 500 }
      );
    }

    // Get logo URL for response
    let logoUrl = null;
    if (data.logo_file_id) {
      const { data: fileRecord } = await supabase
        .from("file_storage")
        .select("file_url")
        .eq("id", data.logo_file_id)
        .single();

      logoUrl = fileRecord?.file_url || null;
    }

    return NextResponse.json({
      message: "Company settings updated successfully",
      company: {
        ...data,
        logo_url: logoUrl,
      },
    });
  } catch (error) {
    console.error("Error updating company:", error);
    return NextResponse.json(
      { error: "Failed to update company settings" },
      { status: 500 }
    );
  }
}
