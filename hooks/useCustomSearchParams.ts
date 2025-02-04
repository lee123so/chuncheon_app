import { usePathname, useSearchParams } from "next/navigation";
import { useRouter } from "next/router"

type NewParamsType = { [key: string]:string}

export const useCustomSearchParams = () =>{
    const router = useRouter();
    const pathname = usePathname();
    const _searchParams = useSearchParams();
    const searchParams = new URLSearchParams(_searchParams.toString());

    const setNewParams = (newParams:NewParamsType) => {
        for(const [key,value] of Object.entries(newParams)){
            if(value) searchParams.set(key,value)
            else searchParams.delete(key)
        }
        return searchParams.toString();
    }
    const setSearchParams = (newParams:NewParamsType) => {
        return router.push(`${pathname}?${setNewParams(newParams)}`)
    }
    return { searchParams:Object.fromEntries(searchParams), setSearchParams }
}