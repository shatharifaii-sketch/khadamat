import { useTranslation } from "react-i18next";
import { Card, CardContent } from "@/components/ui/card";
import { useServiceForm } from "@/hooks/useServiceForm";
import ServiceFormHeader from "./ServiceFormHeader";
import ServiceBasicInfo from "./ServiceBasicInfo";
import ServicePricing from "./ServicePricing";
import ServiceLocation from "./ServiceLocation";
import ServiceContact from "./ServiceContact";
import ServiceExperience from "./ServiceExperience";
import ServiceFormSubmit from "./ServiceFormSubmit";
import { useCallback, useEffect } from "react";
import {
  PENDING_SERVICE_KEY,
  usePendingService,
} from "@/hooks/usePendingService";
import ServiceImages, { MediaItem } from "../Service/ui/EditServiceImages";
import { Service } from "@/hooks/useAdminFunctionality";
import ServiceLinks, { ServiceLink } from "./ServiceLinks";
import WhatsappNumberInput from "./WhatsappNumberInput";
import AppointmentsCheck from "./AppointmentsCheck";

interface ServiceFormProps {
  serviceToEdit?: Service | null;
}

/** Groups related fields under a heading, separated by a rule. */
const FormSection = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <section className="space-y-5 border-t pt-8 first:border-t-0 first:pt-0">
    <h2 className="text-base font-semibold">{title}</h2>
    {children}
  </section>
);

const ServiceForm = ({ serviceToEdit }: ServiceFormProps) => {
  const { t } = useTranslation("services");
  const {
    formData,
    handleInputChange,
    handleSubmit,
    handleFieldBlur,
    isEditMode,
    isCreating,
    isUpdating,
    canPostService,
    pendingService,
    getFieldError,
  } = useServiceForm(serviceToEdit);

  const { clearPendingService, savePendingService } = usePendingService();

  useEffect(() => {
    if (!isEditMode && pendingService) {
      clearPendingService();
    }
  }, [isEditMode, pendingService, clearPendingService]);

  const handleMediaChange = useCallback(
    (media: MediaItem[]) => {
      handleInputChange("media", media);
    },
    [handleInputChange],
  );

  return (
    <Card className="shadow-sm">
      <ServiceFormHeader
        isEditMode={isEditMode}
        hasPendingService={!!pendingService && !isEditMode}
      />
      <CardContent className="p-5 pt-0 md:p-8 md:pt-0">
        <form onSubmit={handleSubmit} className="space-y-10">
          <FormSection title={t("post_service.section_basics")}>
          <ServiceBasicInfo
            title={formData.title}
            category={formData.category}
            description={formData.description}
            onTitleChange={(value) => handleInputChange("title", value)}
            onCategoryChange={(value) => handleInputChange("category", value)}
            onDescriptionChange={(value) =>
              handleInputChange("description", value)
            }
            onTitleBlur={() => handleFieldBlur("title")}
            onDescriptionBlur={() => handleFieldBlur("description")}
            titleError={getFieldError("title")}
            categoryError={getFieldError("category")}
            descriptionError={getFieldError("description")}
          />
          </FormSection>

          <FormSection title={t("post_service.section_pricing")}>
          <div className="grid items-end gap-4 sm:grid-cols-2">
            <ServicePricing
              price={formData.price}
              onPriceChange={(value) => handleInputChange("price", value)}
              onPriceBlur={() => handleFieldBlur("price")}
              priceError={getFieldError("price")}
            />
            <AppointmentsCheck
              check={formData.with_appointments}
              onChange={(value) =>
                handleInputChange("with_appointments", value)
              }
              availability={formData.availability}
              onAvailabilityChange={(value) =>
                handleInputChange("availability", value)
              }
              isServiceEditMode={isEditMode}
            />
          </div>

          <ServiceExperience
            experience={formData.experience}
            onExperienceChange={(value) =>
              handleInputChange("experience", value)
            }
          />
          </FormSection>

          <FormSection title={t("post_service.section_contact")}>
          <ServiceLocation
            is_online={formData.is_online}
            onOnlineChange={(value) => handleInputChange("is_online", value)}
            location={formData.location}
            onLocationChange={(value) => handleInputChange("location", value)}
            onLocationBlur={() => handleFieldBlur("location")}
            locationError={getFieldError("location")}
          />

          <ServiceContact
            phone={formData.phone}
            email={formData.email}
            onPhoneChange={(value) => handleInputChange("phone", value)}
            onEmailChange={(value) => handleInputChange("email", value)}
            onPhoneBlur={() => handleFieldBlur("phone")}
            onEmailBlur={() => handleFieldBlur("email")}
            phoneError={getFieldError("phone")}
            emailError={getFieldError("email")}
          />

          <ServiceLinks
            socialLinks={formData.links as ServiceLink[]}
            onChange={(value) => handleInputChange("links", value)}
          />

          <WhatsappNumberInput
            whatsappNumber={formData.whatsapp_number}
            onChange={(value) => handleInputChange("whatsapp_number", value)}
            error={getFieldError("whatsapp_number")}
          />

          </FormSection>

          <FormSection title={t("post_service.section_media")}>
          {/* <ServicePortfolio onImagesChange={(images) => {
            handleInputChange('images', images);
          }} /> */}
          <ServiceImages
            onMediaChange={handleMediaChange}
            serviceMedia={serviceToEdit?.service_media}
          />
          </FormSection>

          <ServiceFormSubmit
            savePendingService={() => {
              localStorage.setItem(
                PENDING_SERVICE_KEY,
                JSON.stringify(formData),
              );
            }}
            isCreating={isCreating || isUpdating}
            canPostService={canPostService}
            isEditMode={isEditMode}
          />
        </form>
      </CardContent>
    </Card>
  );
};

export default ServiceForm;
