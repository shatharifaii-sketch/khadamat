
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FaFacebook, FaInstagram } from 'react-icons/fa6';

const Footer = () => {
  const { t } = useTranslation("footer");
  return (
    <footer className="bg-card py-12 px-4 border-t border-border">
      <div className="max-w-6xl mx-auto text-center">
        <div className="flex items-center justify-center space-x-2 space-x-reverse mb-4">
          <img src="/application_logo_cut.png" className='h-12' alt="cut logo" />
        </div>
        <p className="text-muted-foreground text-large mb-6">
          {t("description")}
        </p>
        <div className="flex flex-wrap justify-center gap-6 text-large mb-6">
          <Link to="/about" className="text-muted-foreground hover:text-primary-ink">{t("about")}</Link>
          <Link to="/contact" className="text-muted-foreground hover:text-primary-ink">{t("contact")}</Link>
          <Link to="/faq" className="text-muted-foreground hover:text-primary-ink">{t("faqs")}</Link>
        </div>
        <div className="flex justify-center gap-4 mb-6">
          <a 
            href="https://www.facebook.com/profile.php?id=61578182502625" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-muted-foreground hover:text-primary-ink transition-colors"
            aria-label="Facebook"
          >
            <FaFacebook size={24} />
          </a>
          <a 
            href="https://www.instagram.com/khedemtak/?utm_source=ig_web_button_share_sheet" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-muted-foreground hover:text-primary-ink transition-colors"
            aria-label="Instagram"
          >
            <FaInstagram size={24} />
          </a>
        </div>
        <div className="pt-6 border-t border-border text-muted-foreground flex flex-col">
          <span>
             © 2024 خدمتك. جميع الحقوق محفوظة.
          </span>
          <span>
            © 2024 Khedemtak, LLC. All rights reserved.
          </span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
