import { useCategoryServices } from '@/hooks/useServices'
import ServiceCard from './ServiceCard';
import { useNavigate } from 'react-router-dom';
import { useServiceViews } from '@/hooks/useServiceViews';

interface Props {
    category: string,
    serviceId: string
}

const CategoryServices = ({ category, serviceId }: Props) => {
    const data = useCategoryServices(category, serviceId);
    const navigate = useNavigate();
    const { incrementView } = useServiceViews();

    console.log(data);
    return (
        <div className='space-y-4'>
            <h1 className='text-lg font-bold'>خدمات من نفس القسم</h1>
            {data.length > 0 ? (
                <ul className='flex items-stretch gap-4 overflow-x-auto scrollbar-hide py-4 px-1'>
                {data?.map((service) => (
                    <li key={service.id} className='flex'>
                        <ServiceCard service={service} />
                    </li>
                ))}
            </ul>
            ) : (
                <p className='text-muted-foreground'>لا يوجد خدمات اخرى في هذا القسم</p>
            )}
        </div>
    )
}

export default CategoryServices