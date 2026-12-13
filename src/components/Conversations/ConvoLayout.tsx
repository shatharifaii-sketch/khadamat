import React from "react";
import { Card } from "../ui/card";
import { useTranslation } from "react-i18next";

interface Props {
  children: React.ReactNode;
}

const ConvoLayout = ({ children }: Props) => {
  const { t } = useTranslation("chat");

  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-6 sm:px-6 md:py-10">
      <h1 className="text-2xl font-bold md:text-3xl">{t("convos_title")}</h1>
      <Card className="overflow-hidden shadow-sm">{children}</Card>
    </div>
  );
};

export default ConvoLayout;
