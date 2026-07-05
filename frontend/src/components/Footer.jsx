import { Zap, Twitter, Instagram, Linkedin, Youtube } from "lucide-react";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-black" data-testid="site-footer">
      <div className="container-x py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-9 h-9 rounded-xl bg-yellow-400 flex items-center justify-center text-black">
                <Zap size={18} strokeWidth={2.5} />
              </div>
              <span className="font-display font-bold text-xl">LearnStack</span>
            </div>
            <p className="text-neutral-400 max-w-md leading-relaxed">
              Premium courses built by operators who've shipped real products.
              Learn the craft, land the role, build the company.
            </p>
            <div className="flex gap-3 mt-6">
              {[Twitter, Instagram, Linkedin, Youtube].map((Icon, i) => (
                <a
                  key={i}
                  href="#"
                  className="w-10 h-10 rounded-full glass flex items-center justify-center hover:border-yellow-400/50 transition-colors"
                >
                  <Icon size={16} />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Platform</h4>
            <ul className="space-y-3 text-neutral-400 text-sm">
              <li><a href="#courses" className="hover:text-yellow-400">Courses</a></li>
              <li><a href="#features" className="hover:text-yellow-400">Features</a></li>
              <li><a href="#pricing" className="hover:text-yellow-400">Pricing</a></li>
              <li><Link to="/admin/login" className="hover:text-yellow-400">Admin</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Legal</h4>
            <ul className="space-y-3 text-neutral-400 text-sm">
              <li><a href="#" className="hover:text-yellow-400">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-yellow-400">Terms of Service</a></li>
              <li><a href="#" className="hover:text-yellow-400">Refund Policy</a></li>
              <li><a href="#" className="hover:text-yellow-400">Contact</a></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-white/10 flex flex-col md:flex-row justify-between gap-4 text-sm text-neutral-500">
          <p>© 2026 LearnStack. All rights reserved.</p>
          <p>Crafted for creators, engineers & operators.</p>
        </div>
      </div>
    </footer>
  );
}
