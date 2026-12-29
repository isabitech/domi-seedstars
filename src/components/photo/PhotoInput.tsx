import React, { useEffect, useRef, useState } from 'react';
import { Avatar, Button, Modal, Space, Typography, Upload } from 'antd';
import { CameraOutlined, DeleteOutlined, UploadOutlined, UserOutlined } from '@ant-design/icons';
import { toast } from 'sonner';
import { fileToCompressedDataUrl, toCompressedDataUrl } from '../../utils/image';

const CameraModal: React.FC<{ onCapture: (photo: string) => void; onClose: () => void }> = ({ onCapture, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let stream: MediaStream | undefined;
    let closed = false;
    const start = async () => {
      try {
        const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (closed) {
          media.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = media;
        if (videoRef.current) videoRef.current.srcObject = media;
      } catch {
        if (!closed) setError('The camera could not be opened. Allow camera access in your browser, or upload a picture instead.');
      }
    };
    start();
    return () => {
      closed = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const capture = () => {
    const video = videoRef.current;
    if (!video) return;
    onCapture(toCompressedDataUrl(video, video.videoWidth, video.videoHeight));
    onClose();
  };

  return (
    <Modal open title="Take Photograph" okText="Capture" onOk={capture} okButtonProps={{ disabled: !ready }} onCancel={onClose}>
      {error
        ? <Typography.Text type="danger">{error}</Typography.Text>
        : <video ref={videoRef} autoPlay playsInline muted onLoadedData={() => setReady(true)} style={{ width: '100%', borderRadius: 8 }} />}
    </Modal>
  );
};

interface PhotoInputProps {
  /** Set by Form.Item. undefined = unchanged, null = removed, string = new picture. */
  value?: string | null;
  onChange?: (value: string | null) => void;
  /** The saved photograph, shown until it is replaced or removed. */
  current?: React.ReactNode;
}

/** Capture a photograph with the camera or upload one. Use inside a Form.Item. */
export const PhotoInput: React.FC<PhotoInputProps> = ({ value, onChange, current }) => {
  const [cameraOpen, setCameraOpen] = useState(false);
  const hasPhoto = !!value || (value === undefined && !!current);

  const handleFile = async (file: File) => {
    try {
      onChange?.(await fileToCompressedDataUrl(file));
    } catch {
      toast.error('This file could not be read as a picture. Please choose a JPEG or PNG.');
    }
  };

  return (
    <Space size="middle" align="center" wrap>
      {value
        ? <img src={value} alt="Selected photograph" style={{ width: 96, height: 96, objectFit: 'cover', borderRadius: 8 }} />
        : (hasPhoto ? current : <Avatar shape="square" size={96} icon={<UserOutlined />} />)}
      <Space wrap>
        <Button icon={<CameraOutlined />} onClick={() => setCameraOpen(true)}>Take Photo</Button>
        <Upload accept="image/*" showUploadList={false} beforeUpload={(file) => { handleFile(file); return false; }}>
          <Button icon={<UploadOutlined />}>Upload</Button>
        </Upload>
        {hasPhoto && <Button danger icon={<DeleteOutlined />} onClick={() => onChange?.(null)}>Remove</Button>}
      </Space>
      {cameraOpen && <CameraModal onCapture={(photo) => onChange?.(photo)} onClose={() => setCameraOpen(false)} />}
    </Space>
  );
};
