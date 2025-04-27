"use client";
import { MagnifyingGlassIcon } from "@heroicons/react/24/solid";
import { Button, Input, SharedSelection } from "@heroui/react";

type InputWithButtonProps = {
  placeholder: string;
  buttonTitle: string;
  inputChange: (value: string) => void;
  onSubmit: () => void;
  label: string;
  discription: string;
  startContent?: React.ReactNode;
};

export default function InputWithButton({
  placeholder,
  inputChange,
  buttonTitle,
  onSubmit,
  discription,
  startContent,
  label,
}: InputWithButtonProps) {
  return (
    <div className="flex gap-2 items-center w-full">
      <Input
        isRequired
        fullWidth
        radius="sm"
        className="text-gray-500"
        isClearable
        label={label}
        labelPlacement="outside"
        description={discription}
        errorMessage="Please enter a valid email"
        aria-label={placeholder}
        placeholder={placeholder}
        startContent={startContent}
        onChange={(e) => inputChange(e.target.value)}
      />
      <Button size="md" radius="sm" onPress={onSubmit}>
        {buttonTitle}
      </Button>
    </div>
  );
}
