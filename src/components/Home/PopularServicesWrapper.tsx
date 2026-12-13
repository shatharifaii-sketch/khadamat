import React, { Suspense } from 'react'
import ErrorBoundary from '../ErrorBoundary'
import PopularServicesList from './components/PopularServicesList'
import ServiceCardSkeleton from '../FindService/ServiceCardSkeleton'
import { useTranslation } from 'react-i18next';

const PopularServicesWrapper = () => {
  const { t } = useTranslation("home");
  const lang = localStorage.getItem("language") || "en";

  return (
    <div className="lg:w-4/6 mx-auto px-3 sm:px-5 md:px-10 py-7">
      <p className="text-lg md:text-2xl font-semibold text-start">
        {t("popular_services.title")}
      </p>
      <p className="text-sm md:text-md text-start text-muted-foreground">{t("popular_services.description")}</p>
      <div className="my-2 border-t border-muted-foreground/20" />
      <Suspense
        fallback={
          <div className="flex gap-4 overflow-hidden px-5 py-5 md:px-16" role="status" aria-busy="true">
            {Array.from({ length: 4 }, (_, i) => (
              <ServiceCardSkeleton key={i} className="w-72 shrink-0" />
            ))}
          </div>
        }
      >
        <ErrorBoundary fallback={<p className="py-8 text-center text-sm text-muted-foreground">{t("popular_services.error")}</p>}>
          <PopularServicesList />
        </ErrorBoundary>
      </Suspense>
    </div>
  )
}

export default PopularServicesWrapper