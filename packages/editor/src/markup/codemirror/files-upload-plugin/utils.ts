import {isFilesFromHtml, isFilesOnly} from 'src/common/utils/clipboard';

export {default as uniqueId} from 'es-toolkit/compat/uniqueId';
export {isImageFile} from 'src/common/utils/clipboard';

export function getTransferFiles(data: DataTransfer | null): File[] | null {
    if (!data) return null;
    if (!isFilesOnly(data) && !isFilesFromHtml(data)) return null;
    return Array.from(data.files);
}
