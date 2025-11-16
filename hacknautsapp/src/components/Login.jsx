import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
function Login() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  return (
    <>
      {/* LOGIN FORM */}
      <div className="w-full h-screen flex justify-center items-center bg-blue-50">
        <div className="bg-white p-8 rounded-lg shadow-lg w-96">
          <h2 className="text-2xl font-bold text-center mb-6 text-blue-700">
            Login to Your Account
          </h2>

          {/* Email */}
          <label className="block mb-3 text-gray-700">Email</label>
          <input
            type="email"
            placeholder="Enter your email"
            className="w-full px-3 py-2 border rounded-md mb-4 outline-none"
          />

          {/* Password */}
          <label className="block mb-3 text-gray-700">Password</label>
          <input
            type="password"
            placeholder="Enter your password"
            className="w-full px-3 py-2 border rounded-md mb-6 outline-none"
          />

          {/* Login Button */}
          <button
            onClick={() => navigate("/dashboard")}
            className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-800 transition"
          >
            Log In
          </button>
          <Link to="/register">
            <p className="text-center text-sm mt-4 text-gray-600">
              Don’t have an account?{" "}
              <span className="text-blue-600 cursor-pointer">Sign up</span>
            </p>
          </Link>
        </div>
      </div>
    </>
  );
}

export default Login;
