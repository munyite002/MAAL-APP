import { clsx } from "clsx";
import { TouchableOpacity } from "react-native";

interface CardProps {
    children: React.ReactNode;
    className?: string;
    props?: any;
    variant?: "default" | "effects" ;
    onPress?: () => void;
}

export default function Card({children, className="", props, variant="default", onPress}: CardProps) {
    const variantClasses = {
        default: "bg-whiteBg px-3 py-6 rounded-lg",
        effects: "bg-whiteBg rounded-lg drop-shadow-3xl",
    }

      const variantStyles = {
        default: {
            elevation: 2,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.08,
            shadowRadius: 4,
        },
        effects: {
            elevation: 8,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.18,
            shadowRadius: 10,
        },
    };
    
    return (
        <TouchableOpacity className={clsx(variantClasses[variant], className)}
            onPress={onPress}
            style={variantStyles[variant]}
            {...props}
        >
            
                {children}
             
        </TouchableOpacity>
    );
}