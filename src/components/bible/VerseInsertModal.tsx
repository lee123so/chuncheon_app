"use client";

import {
  Button,
  Modal,
  ModalBody,
  ModalContent,
  ModalHeader,
} from "@heroui/react";

import { passageToText } from "@/apis/bibleApi";
import BibleReader from "@/components/bible/BibleReader";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  /** 고른 구절을 글로 바꿔 넘겨준다. */
  onInsert: (text: string) => void;
};

/** 만나 글에 넣을 성경 구절을 고르는 창 */
export default function VerseInsertModal({ isOpen, onClose, onInsert }: Props) {
  return (
    <Modal
      isOpen={isOpen}
      placement="center"
      scrollBehavior="inside"
      size="2xl"
      onClose={onClose}
    >
      <ModalContent>
        <ModalHeader className="flex flex-col">
          성경 구절 넣기
          <span className="text-xs font-normal text-gray-400">
            넣을 절을 눌러 고른 뒤 아래 버튼을 눌러 주세요.
          </span>
        </ModalHeader>
        <ModalBody className="pb-0">
          {isOpen && (
            <BibleReader
              inline
              renderActions={(passage) => (
                <Button
                  color="primary"
                  radius="full"
                  size="sm"
                  onPress={async () => {
                    onInsert(await passageToText(passage));
                    onClose();
                  }}
                >
                  이 구절 넣기
                </Button>
              )}
            />
          )}
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}
