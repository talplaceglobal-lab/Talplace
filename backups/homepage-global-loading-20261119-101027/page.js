import HomeHero from "../../component/home/Home.jsx";
import LandingSections from "../../component/home/LandingSection.jsx";



export default function Home() {
  return (
    <main className="min-h-screen bg-white text-[#092440] transition-colors duration-300 dark:bg-[#071521] dark:text-gray-100">
   

      <HomeHero />

      <LandingSections />
    </main>
  );
}