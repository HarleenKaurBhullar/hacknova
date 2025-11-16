import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
// --- Helper Component for Feature Cards ---
const FeatureCard = ({ title, icon, description }) => (
  <div className="p-6 bg-gray-50 rounded-xl shadow-lg hover:shadow-xl transition duration-300 transform hover:-translate-y-1 border border-gray-100 text-center">
    <div className="text-5xl mb-4">{icon}</div>
    <h3 className="text-xl font-bold text-gray-800 mb-2">{title}</h3>
    <p className="text-gray-600">{description}</p>
  </div>
);

/**
 * Main App component serving as the Home Page.
 */
function App() {
  // useState is kept but the 'open' state is not used for a sidebar in this Home page context.
  // const [open, setOpen] = useState(false);

  // Placeholder for the college image, since local file paths don't work here.
  const collegeImage = "/clg_front_pic.jpg";

  // Function to simulate navigation in this single-file environment
  const handleNavigation = (path) => {
    // If this were integrated with React Router, you would call navigate(path)
    alert(`Simulating navigation to: ${path}`);
  };
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-white font-inter">
      {/* NAVBAR: Retains your desired black background and button styles */}
      <nav className="w-full bg-black text-white px-6 py-3 flex justify-between items-center shadow-lg">
        {/* Logo/Branding placeholder */}
        <div className="text-2xl flex gap-4 font-bold text-white tracking-wider ">
          {/* Logo of campus buddy */}
          <img
            src="/logo_of_hacknauts_app.webp"
            className="w-8 h-8"
            alt="logo"
          />
          Campus<span className="text-blue-500">Buddy</span>
        </div>

        {/* Navigation/Auth Buttons */}
        <div className="flex gap-4">
          <button
            onClick={() => navigate("/login")}
            className="
              bg-blue-500
              text-white 
              px-4 py-2 
              rounded-md 
              transition 
              duration-300 
              hover:bg-blue-900 
              hover:-translate-y-1 
              hover:shadow-lg 
            "
          >
            Log in
          </button>

          <button
            onClick={() => navigate("/register")}
            className="
              bg-blue-500
              text-white 
              px-4 py-2 
              rounded-md 
              transition 
              duration-300 
              hover:bg-blue-900 
              hover:-translate-y-1 
              hover:shadow-lg 
            "
          >
            Sign in
          </button>
        </div>
      </nav>

      {/* Main Content Container */}
      <div className="container mx-auto px-4 py-10">
        {/* image of college */}
        <div className="w-full rounded-xl overflow-hidden shadow-xl">
          <img
            src={collegeImage}
            alt="University Campus Front"
            className="w-full h-72 object-cover md:h-96"
          />
        </div>

        {/* Name of app (Central Branding) */}
        <div className="text-center mt-12">
          <h1 className="text-5xl md:text-6xl font-extrabold text-gray-800 tracking-tight leading-tight">
            Welcome to{" "}
            <span className="text-blue-600 drop-shadow-md">Campus Buddy</span>
          </h1>
          <p className="text-lg md:text-xl text-gray-500 mt-4 max-w-3xl mx-auto">
            Your centralized hub for academic resources, event coordination, and
            managing your entire campus life efficiently.
          </p>
          <div className="mt-4 w-40 mx-auto h-1.5 bg-blue-600 rounded-full opacity-75"></div>
        </div>

        {/* Call to Action Button: Start Now */}
        <div className="mt-16 flex justify-center items-center">
          <button
            onClick={() => navigate("/login")}
            className="
                    bg-blue-700 
                    text-white 
                    text-xl 
                    font-semibold 
                    px-10 py-4 
                    rounded-full 
                    shadow-2xl 
                    transition 
                    duration-300 
                    uppercase
                    tracking-wider
                    transform 
                    hover:bg-blue-800 
                    hover:scale-[1.05]
                    ring-4 ring-blue-300 ring-opacity-50
                "
          >
            Start Your Journey Now
          </button>
        </div>

        {/* Feature Section */}
        <div className="mt-20 pt-8 border-t border-gray-200">
          <h2 className="text-3xl font-bold text-center text-gray-800 mb-10">
            What We Offer
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <FeatureCard
              title="Chat with pdf"
              icon="📚"
              description="Access lecture notes, schedules, and assignment submissions in one place."
            />
            <FeatureCard
              title="Campus Chatbot"
              icon="📅"
              description="Stay updated with all student activities, cultural festivals, and deadlines."
            />
            <FeatureCard
              title="Pdf Summarizer"
              icon="🤝"
              description="Connect with classmates, form study groups, and collaborate on projects effortlessly."
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
