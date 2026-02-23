"use client";

import { useState, useEffect } from "react";
import { Building2, Upload, Save, X } from "lucide-react";

export default function CompanySettings() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [logoPreview, setLogoPreview] = useState(null);
  const [logoFile, setLogoFile] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    country: "",
    timezone: "Asia/Karachi",
    currency: "PKR",
    fiscal_year_start: "",
    date_format: "DD/MM/YYYY",
    time_format: "24h",
  });

  const timezones = [
    "Asia/Karachi",
    "Asia/Kolkata",
    "Asia/Dhaka",
    "Asia/Colombo",
    "Asia/Kathmandu",
    "Asia/Kabul",
    "Asia/Dubai",
    "Asia/Riyadh",
    "Asia/Shanghai",
    "Asia/Tokyo",
    "Asia/Singapore",
    "UTC",
  ];

  const currencies = [
    "PKR",
    "INR",
    "BDT",
    "LKR",
    "NPR",
    "AFN",
    "USD",
    "EUR",
    "GBP",
    "AED",
    "SAR",
    "CNY",
    "JPY",
    "SGD",
  ];

  const dateFormats = ["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD", "DD-MM-YYYY"];

  const timeFormats = ["12h", "24h"];

  useEffect(() => {
    fetchCompanySettings();
  }, []);

  const fetchCompanySettings = async () => {
    try {
      const response = await fetch("/api/company");
      if (response.ok) {
        const data = await response.json();
        if (data.company) {
          setFormData({
            name: data.company.name || "",
            email: data.company.email || "",
            phone: data.company.phone || "",
            address: data.company.address || "",
            city: data.company.city || "",
            country: data.company.country || "",
            timezone: data.company.timezone || "Asia/Karachi",
            currency: data.company.currency || "PKR",
            fiscal_year_start: data.company.fiscal_year_start || "",
            date_format: data.company.date_format || "DD/MM/YYYY",
            time_format: data.company.time_format || "24h",
          });
          if (data.company.logo_url) {
            setLogoPreview(data.company.logo_url);
          }
        }
      }
    } catch (err) {
      console.error("Error fetching company settings:", err);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError("");
    setSuccess("");
  };

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setError("Logo file size must be less than 2MB");
        return;
      }

      const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
      if (!allowedTypes.includes(file.type)) {
        setError("Logo must be a JPG, PNG, or WebP image");
        return;
      }

      setLogoFile(file);

      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      let response;

      if (logoFile) {
        const submitData = new FormData();
        submitData.append("name", formData.name);
        submitData.append("email", formData.email);
        submitData.append("phone", formData.phone || "");
        submitData.append("address", formData.address || "");
        submitData.append("city", formData.city || "");
        submitData.append("country", formData.country || "");
        submitData.append("timezone", formData.timezone);
        submitData.append("currency", formData.currency);
        submitData.append(
          "fiscal_year_start",
          formData.fiscal_year_start || ""
        );
        submitData.append("date_format", formData.date_format);
        submitData.append("time_format", formData.time_format);
        submitData.append("logo", logoFile);

        response = await fetch("/api/company", {
          method: "PUT",
          body: submitData,
        });
      } else {
        response = await fetch("/api/company", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
      }

      const data = await response.json();

      if (response.ok) {
        setSuccess("Company settings updated successfully!");
        setLogoFile(null);
        if (data.company?.logo_url) {
          setLogoPreview(data.company.logo_url);
        }
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(data.error || "Failed to update settings");
      }
    } catch (err) {
      setError("An error occurred while updating settings");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-3 pt-2">
      <div className="bg-white rounded-xl border border-neutral-200 p-4">
        {/* Header */}
        <div className="flex items-center gap-3 mb-4 pb-4 border-b border-neutral-200">
          <div className="w-10 h-10 bg-[#E6F7F7] rounded-lg flex items-center justify-center">
            <Building2 className="w-5 h-5 text-[#018790]" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-neutral-900">
              Company & General Settings
            </h2>
            <p className="text-sm text-neutral-500">
              Configure your company identity and basic information
            </p>
          </div>
        </div>

        {/* Success/Error Messages */}
        {success && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg flex items-center justify-between">
            <span className="text-sm">{success}</span>
            <button
              onClick={() => setSuccess("")}
              className="text-green-700 hover:text-green-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center justify-between">
            <span className="text-sm">{error}</span>
            <button
              onClick={() => setError("")}
              className="text-red-700 hover:text-red-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Company Logo */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Company Logo
            </label>
            <div className="flex items-center gap-4">
              {logoPreview ? (
                <img
                  src={logoPreview}
                  alt="Logo"
                  className="w-20 h-20 rounded-lg border border-neutral-200 object-cover"
                />
              ) : (
                <div className="w-20 h-20 rounded-lg border border-gray-300 bg-gray-50 flex items-center justify-center">
                  <Building2 className="w-8 h-8 text-gray-400" />
                </div>
              )}
              <label className="cursor-pointer px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors inline-flex items-center gap-2 text-sm">
                <Upload className="w-4 h-4" />
                Upload Logo
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleLogoChange}
                  className="hidden"
                />
              </label>
              <span className="text-xs text-gray-500">
                Max 2MB, PNG, JPG or WebP
              </span>
            </div>
          </div>

          {/* Company Information */}
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Company Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                placeholder="Enter company name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                placeholder="company@example.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone
              </label>
              <input
                type="text"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                placeholder="+92 300 1234567"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Office Address
              </label>
              <textarea
                name="address"
                value={formData.address}
                onChange={handleChange}
                rows="2"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent resize-none"
                placeholder="Enter office address"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                City
              </label>
              <input
                type="text"
                name="city"
                value={formData.city}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                placeholder="Enter city"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Country
              </label>
              <input
                type="text"
                name="country"
                value={formData.country}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                placeholder="Enter country"
              />
            </div>
          </div>

          {/* Regional Settings */}
          <div className="pt-4 border-t border-gray-200">
            <h3 className="text-base font-semibold text-gray-900 mb-3">
              Regional Settings
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Timezone
                </label>
                <select
                  name="timezone"
                  value={formData.timezone}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                >
                  {timezones.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Currency
                </label>
                <select
                  name="currency"
                  value={formData.currency}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                >
                  {currencies.map((curr) => (
                    <option key={curr} value={curr}>
                      {curr}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Date Format
                </label>
                <select
                  name="date_format"
                  value={formData.date_format}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                >
                  {dateFormats.map((format) => (
                    <option key={format} value={format}>
                      {format}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Time Format
                </label>
                <select
                  name="time_format"
                  value={formData.time_format}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                >
                  {timeFormats.map((format) => (
                    <option key={format} value={format}>
                      {format === "12h" ? "12 Hour" : "24 Hour"}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Fiscal Year Start
                </label>
                <input
                  type="date"
                  name="fiscal_year_start"
                  value={formData.fiscal_year_start}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                />
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end pt-4 border-t border-gray-200">
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 bg-[#018790] text-white rounded-lg hover:bg-[#016b73] transition-colors disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-2 font-medium"
            >
              <Save className="w-4 h-4" />
              {loading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
